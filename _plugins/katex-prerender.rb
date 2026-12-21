require "cgi"
require "json"
require "open3"

# Renders $...$ and $$...$$ math, and the \(...\) and \[...\] that kramdown
# makes of $$...$$ in Markdown, to HTML with KaTeX at build time, so pages
# arrive typeset instead of flashing raw TeX until the browser renders it.
# Text inside <script>, <style>, <pre>, <code>, <textarea> and <title> (e.g.
# the BibTeX blocks) is left alone. A page gets KaTeX's scripts (BROWSER_KATEX)
# only if some of its math could not be rendered here, e.g. because Node.js is
# missing; then the browser renders it.
module Jekyll
  module KatexPrerender
    RENDERER = File.join(__dir__, "katex", "render.js")
    SKIP = %w[script style pre code textarea title].freeze
    MATH = /
      (?<!\\)\$\$(?<display>.+?)(?<!\\)\$\$ | \\\[(?<display>.+?)\\\] |
      (?<![\\$])\$(?!\s)(?<inline>[^$]+?)(?<![\s\\])\$(?!\d) | \\\((?<inline>.+?)\\\)
    /mx
    BROWSER_KATEX = <<~HTML
      <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js" crossorigin="anonymous"></script>
      <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js" crossorigin="anonymous"></script>
      <script>
        document.addEventListener("DOMContentLoaded", function () {
          renderMathInElement(document.body, {
            delimiters: [
              { left: "$$", right: "$$", display: true },
              { left: "\\\\[", right: "\\\\]", display: true },
              { left: "$", right: "$", display: false },
              { left: "\\\\(", right: "\\\\)", display: false }
            ]
          });
        });
      </script>
    HTML

    @cache = {}
    @node_missing = false

    class << self
      def process(doc)
        html = doc.output
        return unless html&.match?(/\$|\\[(\[]/)

        parts = html.split(/(<[^>]+>)/)
        skip_depth = 0
        jobs = []
        parts.each_with_index do |part, i|
          if part.start_with?("<")
            name = part[%r{\A</?([a-zA-Z0-9]+)}, 1]&.downcase
            next unless SKIP.include?(name) && !part.end_with?("/>")

            skip_depth += part.start_with?("</") ? -1 : 1
            skip_depth = 0 if skip_depth.negative?
          elsif skip_depth.zero?
            part.scan(MATH) { jobs << [i, Regexp.last_match] }
          end
        end
        return if jobs.empty?

        rendered = render(jobs.map { |_, m| [tex(m), !m[:display].nil?] })
        doc.output = html.sub("</body>") { "#{BROWSER_KATEX}</body>" } if rendered.nil?
        return if rendered.nil?

        # replace from the end of each text part so match offsets stay valid
        jobs.zip(rendered).reverse_each do |(i, m), out|
          next if out.nil?

          # keep punctuation that follows the math on its line ("$\ell_2$-")
          tail = parts[i][m.end(0)..]
          glued = tail[/\A[^\s$]+/]
          if glued
            out = %(<span class="math-glued">#{out}#{glued}</span>)
            tail = tail[glued.length..]
          end
          parts[i] = parts[i][0...m.begin(0)] + out + tail
        end
        parts << BROWSER_KATEX if rendered.include?(nil) # (scripts after </html> still run)
        doc.output = parts.join
      end

      private

      def tex(match)
        CGI.unescapeHTML((match[:display] || match[:inline]).strip)
      end

      def render(items)
        return nil if @node_missing

        todo = items.uniq.reject { |it| @cache.key?(it) }
        unless todo.empty?
          payload = todo.map { |t, d| { "tex" => t, "display" => d } }.to_json
          out, err, status = Open3.capture3("node", RENDERER, stdin_data: payload)
          unless status.success?
            Jekyll.logger.warn "KaTeX prerender:", "node failed, leaving math to the browser (#{err.lines.first&.strip})"
            return nil
          end
          todo.zip(JSON.parse(out)).each { |it, html| @cache[it] = html }
        end
        items.map { |it| @cache[it] }
      rescue Errno::ENOENT
        @node_missing = true
        Jekyll.logger.warn "KaTeX prerender:", "node not found, leaving math to the browser"
        nil
      end
    end
  end
end

Jekyll::Hooks.register [:pages, :documents], :post_render do |doc|
  next unless doc.output_ext == ".html"

  Jekyll::KatexPrerender.process(doc)
end
