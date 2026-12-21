require "digest/md5"

# main.css?v=...: a version that changes whenever the styles do, so returning
# visitors get the new ones right away. This replaces the filter of the
# jekyll-cache-bust gem, which looks for the Sass files in assets/_sass; they are
# in _sass here, so its version was always that of an empty string.
module Jekyll
  module CssCacheBust
    def bust_css_cache(file_name)
      site = @context.registers[:site]
      files = Dir[site.in_source_dir("_sass", "**", "*.scss")].sort << site.in_source_dir("assets", "css", "main.scss")
      "#{file_name}?v=#{Digest::MD5.hexdigest(files.map { |f| File.read(f) }.join)}"
    end
  end
end

Liquid::Template.register_filter(Jekyll::CssCacheBust)
