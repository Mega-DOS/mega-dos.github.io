# MD-Design is the only source of specs and ADRs. Read one Git tree per build.
# Mega-DOS contributors and OpenAI Codex. See README.md for local setup.
require "nokogiri"
require "open3"
require "uri"

module MegaDOS
  class DesignPage < Jekyll::PageWithoutAFile
    # The source is Markdown, never a Jekyll template.
    def render_with_liquid?
      false
    end
  end

  class Design < Jekyll::Generator
    priority :high
    REPO = "https://github.com/Mega-DOS/MD-Design"
    TYPES = { "specs" => "Spec", "adr" => "ADR" }.freeze

    def generate(site)
      sibling = File.expand_path("../MD-Design", site.source)
      @root = ENV.fetch("MD_DESIGN", File.directory?(sibling) ? sibling : File.expand_path("~/Developer/MD-Design"))
      @revision = git("rev-parse", "HEAD").strip
      @markdown = site.find_converter_instance(Jekyll::Converters::Markdown)
      @routes = {}
      site.data["design_revision"] = @revision
      entries = TYPES.flat_map do |folder, label|
        files = git("ls-tree", "-r", "--name-only", @revision, "docs/#{folder}").lines(chomp: true)
        files.select! { |path| path.end_with?(".md") && !path.end_with?("/README.md") }
        raise "No #{folder} found in MD-Design" if files.empty?
        files.map do |path|
          number = File.basename(path)[/\A(\d+)-/, 1] or raise "Expected numbered document: #{path}"
          url = "/design/#{folder}/#{number}/"
          raise "Duplicate document #{url}" if @routes.value?(url)
          @routes[path] = url
          { "source_path" => path, "url" => url, "kind" => label, "number" => number }
        end.sort_by { |entry| entry["number"].to_i }
      end

      # Resolve links only after the entire inventory is known.
      questions = spec_questions
      site.data["design"] = entries.map do |entry|
        path = entry.fetch("source_path")
        body = render(path)
        heading = body.at_css("h1") or raise "Missing title: #{path}"
        title = heading.text.sub(/\A\d+\s*·\s*/, "")
        heading.remove
        body.css("a[name]").each { |a| a["id"] ||= a["name"] }
        body.css("a[href]").each { |link| link["href"] = resolve(link["href"], path) }
        body.css("img[src]").each { |image| image["src"] = resolve(image["src"], path, asset: true) }

        entry.merge!(
          "layout" => "design", "section" => "Design",
          "heading" => title, "heading_id" => heading["id"],
          "title" => "#{entry['kind']} #{entry['number']} · #{title}",
          "description" => questions[path] || summary(body, title),
          "source_url" => "#{REPO}/blob/#{@revision}/#{path}",
          "last_modified_at" => git("log", "-1", "--format=%cI", @revision, "--", path).strip,
          "toc" => body.css("h2[id]").map { |h| { "label" => h.text, "id" => h["id"] } }
        )
        page = DesignPage.new(site, site.source, entry["url"].delete_prefix("/"), "index.html")
        page.data.merge!(entry)
        page.content = body.to_html
        site.pages << page
        entry.merge("content" => body.text)
      end
      Jekyll.logger.info "MD-Design:", "#{entries.size} documents from #{@revision[0, 7]}"
    end

    private

    def git(*args)
      out, err, status = Open3.capture3("git", "-C", @root, *args)
      raise "Check MD_DESIGN (#{@root}): #{err}" unless status.success?
      out
    end

    def render(path)
      source = git("show", "#{@revision}:#{path}")
      Nokogiri::HTML5.fragment(@markdown.convert(source))
    end

    # The design README already asks a short question for each spec.
    def spec_questions
      render("README.md").css("tr").each_with_object({}) do |row, result|
        source = row.at_css('td:first-child a[href^="docs/specs/"]')
        result[source["href"]] = row.css("td")[1].text if source && row.css("td").size == 3
      end
    end

    def summary(body, title)
      paragraphs = body.css("p").map(&:text).reject do |p|
        p.match?(/\A(Co-authored|Draft for review|Opening draft|Design direction)/)
      end
      paragraph = paragraphs.find { |p| p.length > 60 } || paragraphs.first || title
      text = paragraph.to_s.sub(/\AAccepted\.\s*/, "").gsub(/\s+/, " ")
      return text if text.length <= 170
      sentence = text[/\A.{50,165}?[.!?](?= )/]
      sentence || text[0, 166].sub(/\s+\S*\z/, "") + "…"
    end

    def resolve(raw, from, asset: false)
      raw = "/" + raw.delete_prefix("#{REPO}/blob/main/") if raw.start_with?("#{REPO}/blob/main/")
      return raw if raw.start_with?("#", "//") || raw.match?(/\A[a-z][a-z0-9+.-]*:/i)
      uri = URI.join("https://source.invalid/#{from}", raw)
      path = uri.path.delete_prefix("/")
      suffix = raw[/[?#].*\z/].to_s
      return @routes[path] + suffix if @routes.key?(path)
      raise "Missing design target in #{from}: #{raw}" if path.match?(%r{\Adocs/(specs|adr)/\d+.*\.md$})
      mode = asset ? "raw" : "blob"
      "#{REPO}/#{mode}/#{@revision}/#{path}#{suffix}"
    end
  end
end
