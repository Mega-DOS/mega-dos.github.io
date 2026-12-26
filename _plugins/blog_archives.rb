# Mega-DOS contributors and OpenAI Codex. Generate one archive per topic or tag.
module MegaDOS
  class BlogArchives < Jekyll::Generator
    def generate(site)
      topics = {}
      site.posts.docs.sort.reverse_each do |post|
        if post.data.key?("topic")
          topic = post.data["topic"]
          raise "Use one topic name in #{post.path}" unless valid_name?(topic)
          (topics[topic] ||= []) << post
        end
        tags = post.data.fetch("tags", [])
        unless tags.all? { |tag| valid_name?(tag) }
          raise "Use a list of tag names in #{post.path}. Quote numbers and YAML keywords."
        end
        raise "Repeated tag in #{post.path}" unless tags.uniq == tags
      end
      site.data["blog_archives"] = {
        "topics" => archives(site, "topic", topics),
        "tags" => archives(site, "tag", site.tags)
      }
    end

    private

    def valid_name?(name)
      name.is_a?(String) && !name.strip.empty? && name == name.strip
    end

    def archives(site, kind, groups)
      directory = "#{kind}s"
      slugs = {}
      groups.keys.sort_by(&:downcase).to_h do |name|
        slug = Jekyll::Utils.slugify(name, mode: "latin")
        raise "Choose a #{kind} with letters or numbers: #{name.inspect}" if slug.empty?
        path = "blog/#{directory}/#{slug}"
        if (other = slugs[slug])
          raise "#{other.inspect} and #{name.inspect} both generate /#{path}/. Use one spelling."
        end
        slugs[slug] = name

        members = groups.fetch(name)
        phrase = kind == "tag" ? "tagged “#{name}”" : "in “#{name}”"
        page = Jekyll::PageWithoutAFile.new(site, site.source, path, "index.html")
        page.data.merge!(
          "layout" => "blog-archive", "section" => "Blog", kind => name,
          "directory" => directory, "posts" => members, "title" => "Posts #{phrase}",
          "description" => "Read the Mega-DOS development blog posts #{phrase}, newest first."
        )
        site.pages << page
        [name, { "url" => page.url, "count" => members.size }]
      end
    end
  end
end
