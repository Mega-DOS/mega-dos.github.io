# Keep visible titles, search results and social previews in sync.
# Mega-DOS contributors and OpenAI Codex. See scripts/cards.mjs.
require "json"
require "nokogiri"
require "digest"

module MegaDOS
  module Metadata
    def metadata(page)
      site = @context.registers[:site].config
      origin = site.fetch("url")
      path = page["url"]
      kind = case page["layout"]
             when "post" then "BlogPosting"
             when "manual", "design" then "TechArticle"
             when "blog-directory", "blog-archive" then "CollectionPage"
             else
               case path
               when "/" then "WebSite"
               when "/docs/", "/blog/", "/design/" then "CollectionPage"
               else "WebPage"
               end
             end
      name = page["title"] || site.fetch("title")
      title = path == "/" ? "Mega-DOS · An open-source operating system for x86-64" : "#{name} · #{site['title']}"
      description = page["seo_description"] || page["description"] || page["excerpt"] || site.fetch("description")
      description = Nokogiri::HTML5.fragment(description.to_s).text.gsub(/\s+/, " ").strip
      description = description[0, 176].sub(/\s+\S*\z/, "") + "…" if description.size > 180
      label = case page["layout"]
              when "post" then page["topic"] || "Development blog"
              when "blog-archive" then "Blog #{page['directory']}"
              when "design" then "#{page['kind']} #{page['number']}"
              when "manual" then "Manual / #{page['group']}"
              else "Mega-DOS"
              end
      parts = [path, name, label, page["image"]]
      parts << page["hero_alt"] if page["hero_alt"]
      key = Digest::SHA256.hexdigest(parts.join("|"))[0, 16]
      image = "#{origin}/assets/cards/#{key}.png"
      article = %w[BlogPosting TechArticle].include?(kind)
      published = page["date"] if kind == "BlogPosting"
      modified = page["last_modified_at"] || page["date"] if article
      publisher = { "@type" => "Organization", "name" => site.fetch("author"), "url" => origin + "/" }
      schema = {
        "@context" => "https://schema.org", "@type" => kind,
        "name" => name, "url" => origin + path, "description" => description,
        "inLanguage" => site.fetch("lang"), "image" => image, "publisher" => publisher
      }
      if article
        schema["headline"] = name
        schema["articleSection"] = label
        schema["author"] = publisher
        schema["mainEntityOfPage"] = origin + path
        schema["datePublished"] = date_to_xmlschema(published) if published
        schema["dateModified"] = date_to_xmlschema(modified) if modified
        schema["isBasedOn"] = page["source_url"] if page["source_url"]
      end
      schema["keywords"] = page["tags"] if kind == "BlogPosting" && !Array(page["tags"]).empty?
      schema["license"] = "https://creativecommons.org/licenses/by/4.0/" if page["source_url"]
      {
        "title" => title, "description" => description, "image" => image,
        "alt" => "#{name} — #{page['hero_alt'] || 'Mega-DOS computer at sunset'}", "label" => label,
        "type" => article ? "article" : "website",
        "published" => schema["datePublished"], "modified" => schema["dateModified"],
        "schema" => JSON.generate(schema).gsub("<", "\\u003c")
      }
    end
  end
end

Liquid::Template.register_filter(MegaDOS::Metadata)
