# Mega-DOS contributors and OpenAI Codex. Generate archives from Jekyll's post tags.
module MegaDOS
  class BlogTags < Jekyll::Generator
    def generate(site)
      site.posts.docs.each do |post|
        tags = post.data.fetch("tags", [])
        unless tags.all? { |tag| tag.is_a?(String) && !tag.strip.empty? && tag == tag.strip }
          raise "Use a list of tag names in #{post.path}. Quote numbers and YAML keywords."
        end
        raise "Repeated tag in #{post.path}" unless tags.uniq == tags
      end
      routes = {}
      site.tags.keys.sort_by(&:downcase).each do |tag|
        slug = Jekyll::Utils.slugify(tag, mode: "latin")
        raise "Choose a tag with letters or numbers: #{tag.inspect}" if slug.empty?
        url = "/blog/tags/#{slug}/"
        if (other = routes.key(url))
          raise "Tags #{other.inspect} and #{tag.inspect} both generate #{url}. Use one spelling."
        end

        routes[tag] = url
        page = Jekyll::PageWithoutAFile.new(site, site.source, "blog/tags/#{slug}", "index.html")
        page.data.merge!(
          "layout" => "tag", "section" => "Blog", "tag" => tag,
          "title" => "Posts tagged “#{tag}”",
          "description" => "Read the Mega-DOS development blog posts tagged “#{tag}”, newest first."
        )
        site.pages << page
      end
      site.data["tag_urls"] = routes
    end
  end
end
