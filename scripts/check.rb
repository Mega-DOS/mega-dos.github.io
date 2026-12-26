# Build production HTML and check what readers and feed clients actually get.
# Mega-DOS contributors and OpenAI Codex. See README.md for usage.
ENV["JEKYLL_ENV"] = "production"
require "jekyll"
require "json"
require "nokogiri"
require "pathname"
require "uri"
require_relative "metadata"

Dir.chdir(File.expand_path("..", __dir__))
site = Jekyll::Site.new(Jekyll.configuration({}))
site.process
origin = site.config.fetch("url")
root = Pathname(site.dest)
pages = root.glob("**/*.html").to_h do |file|
  path = "/" + file.relative_path_from(root).to_s.delete_suffix("index.html")
  [path, Nokogiri::HTML5(file.read, nil, "UTF-8")]
end

# Check both directions, including duplicate slugs that Jekyll would overwrite.
posts = site.posts.docs.sort.reverse
manual = site.collections.fetch("manual").docs.sort_by { |doc| doc.data.fetch("order") }
items = posts + manual
abort "Each manual page needs its own order" unless manual.map { |d| d.data["order"] }.uniq.size == manual.size
items.each do |doc|
  required = %w[title author]
  required += %w[date group description order] if doc.collection.label == "manual"
  required.each do |field|
    abort "#{doc.path} needs #{field}" if doc.data[field].to_s.strip.empty?
  end
end
index = JSON.parse(root.join("search.json").read)
paths = (items.map(&:url) + site.data.fetch("design").map { |e| e.fetch("url") }).sort
abort "Missing or duplicate entry in search" unless index.map { |e| e.fetch("url") }.sort == paths.uniq && paths.uniq == paths
abort "Empty search entry" if index.any? { |e| %w[title section text].any? { |key| e[key].to_s.empty? } }

# Readers can reach each archive from the directory and from every member post.
archives = site.data.fetch("blog_archives")
topics = posts.select { |post| post.data["topic"] }.group_by { |post| post.data["topic"] }
{"tags" => site.tags, "topics" => topics}.each do |kind, groups|
  path = "/blog/#{kind}/"
  routes = archives.fetch(kind)
  directory = pages.fetch(path).css(".archive-index a").map do |link|
    [link.at_css("span").text, link["href"], link.at_css("small").text.strip]
  end
  expected = groups.keys.sort_by(&:downcase).map do |name|
    count = groups.fetch(name).size
    url = routes.fetch(name).fetch("url")
    actual = pages.fetch(url).css(".post-row h2 a").map { |a| a["href"] }
    abort "Wrong posts or order for #{url}" unless actual == groups.fetch(name).map(&:url)
    [name, url, count == 1 ? "1 post" : "#{count} posts"]
  end
  abort "Blog directory mismatch at #{path}" unless directory == expected
  abort "Missing link to #{path}" if groups.any? && !pages.fetch("/blog/").at_css("nav a[href='#{path}']")
end
search_by_url = index.to_h { |entry| [entry.fetch("url"), entry] }
topic_links = posts.to_h do |post|
  topic = post.data["topic"]
  abort "Wrong topic in search for #{post.url}" unless search_by_url.fetch(post.url)["topic"] == topic
  [post.url, topic ? [archives.fetch("topics").fetch(topic).fetch("url")] : []]
end
pages.each do |path, page|
  page.css(".post-row").each do |row|
    url = row.at_css("h2 a, h3 a")["href"]
    abort "Wrong topic for #{url} on #{path}" unless row.css("a.topic").map { |a| a["href"] } == topic_links.fetch(url)
  end
end
posts.each do |post|
  page = pages.fetch(post.url)
  abort "Wrong topic link on #{post.url}" unless page.css("a.topic").map { |a| a["href"] } == topic_links.fetch(post.url)
  tags = post.data.fetch("tags", [])
  links = page.css('a[rel="tag"]').map { |a| a["href"] }
  metadata = page.css('meta[property="article:tag"]').map { |node| node["content"] }
  schema = JSON.parse(page.at_css('script[type="application/ld+json"]').text)
  abort "Wrong tag links on #{post.url}" unless links == tags.map { |tag| archives.fetch("tags").fetch(tag).fetch("url") }
  unless [search_by_url.fetch(post.url).fetch("tags", []), metadata, schema.fetch("keywords", [])].all? { |list| list == tags }
    abort "Wrong tags in search or metadata for #{post.url}"
  end
  next unless post.data.key?("hero_alt")
  hero = page.at_css("img.post-hero")
  unless hero && !hero["alt"].strip.empty? && hero["src"] == post.data["image"]
    abort "A blog hero needs image and hero_alt in #{post.path}"
  end
end

# Resolve links from the page that owns them, including canonical feed URLs.
def check_link(raw, from, origin, root, pages)
  uri = URI.join(origin + from, raw)
  return unless uri.host == URI(origin).host
  path = URI::DEFAULT_PARSER.unescape(uri.path)
  target = root.join(path.delete_prefix("/"))
  abort "#{from} links to missing #{raw}" unless pages.key?(path) || target.file?
  if uri.fragment && !uri.fragment.empty? && pages.key?(path)
    anchor = URI::DEFAULT_PARSER.unescape(uri.fragment)
    abort "#{from} links to missing #{raw}" unless pages[path].css("[id]").any? { |node| node["id"] == anchor }
  end
end

cards = []
artwork = items.to_h { |doc| [doc.url, doc.data["image"]] }
urls = []
pages.each do |path, page|
  abort "Expected one main heading at #{path}" unless page.css("main h1").size == 1
  abort "Invalid canonical URL at #{path}" unless page.at_css('link[rel="canonical"]')["href"] == origin + path
  if path == "/404.html"
    abort "404 must be excluded from indexing" unless page.at_css('meta[name="robots"][content="noindex"]')
  else
    cards << card_for(page, path, origin, artwork[path])
  end
  ids = page.css("[id]").map { |node| node["id"] }
  abort "Duplicate ID at #{path}" unless ids == ids.uniq
  urls << path
  page.css("h1[id], h2[id], h3[id], h4[id], h5[id], h6[id], section[id]").each { |h| urls << "#{path}##{h["id"]}" }
  page.css("[href], [src], [data-index]").each do |node|
    check_link(node["href"] || node["src"] || node["data-index"], path, origin, root, pages)
  end
end

def xml(file)
  Nokogiri::XML(file.read) { |cfg| cfg.strict.nonet }.remove_namespaces!
end

sitemap = xml(root.join("sitemap.xml")).css("loc").map(&:text)
abort "Unexpected sitemap entries" unless sitemap.sort == (pages.keys - ["/404.html"]).map { |path| origin + path }.sort
{"/feed.xml" => posts, "/docs/feed.xml" => manual, "/rss.xml" => posts}.each do |path, docs|
  feed = xml(root.join(path.delete_prefix("/")))
  abort "Incorrect self link in #{path}" unless feed.at_css('link[rel="self"]')["href"] == origin + path
  links = if path == "/rss.xml"
            feed.css("item > link").map(&:text)
          else
            feed.css("entry").map do |entry|
              abort "Missing full text in #{path}" if entry.at_css("content").text.strip.empty?
              entry.at_css("link")["href"]
            end
          end
  expected = docs.sort_by(&:date).reverse.first(10)
  abort "Wrong entries in #{path}" unless links.sort == expected.map { |doc| origin + doc.url }.sort
  if docs == posts
    feed.css("entry, item").each do |entry|
      link = entry.at_css("link")
      url = (link["href"] || link.text).delete_prefix(origin)
      categories = entry.css("category").map { |node| node["term"] || node.text }
      abort "Missing tags in #{path} for #{url}" unless (search_by_url.fetch(url).fetch("tags", []) - categories).empty?
    end
  end
  urls << path
end

# The command dispatcher and its TEST subcommands are the public interface.
reference = pages.fetch("/docs/commands/")
entries = reference.css(".prose h3")
verbs = entries.map(&:text)
if ENV["MD_CORE"]
  source = File.read(File.join(ENV.fetch("MD_CORE"), "monitor/monitor.c"))
  expected = source.scan(/equal\(op, "([A-Z]+)"\)/).flatten.uniq
  abort "Monitor command coverage changed" unless verbs.sort == expected.sort
  tests = source.scan(/equal\(op, "TEST"\) && equal\(word\[1\], "([A-Z]+)"\)/).flatten
  abort "TEST coverage changed" unless reference.css("tbody tr td:first-child").map(&:text).sort == tests.sort
end
entries.each do |heading|
  abort "Missing concept for #{heading.text}" unless heading.next_element.at_css('a[href^="/docs/stage-0/#"]')
end
manual.reject { |doc| doc.data["group"] == "Reference" }.each do |doc|
  page = pages.fetch(doc.url)
  page.css(".prose p code, .prose li code").each do |code|
    next unless verbs.include?(code.text)
    expected = "/docs/commands/##{code.text.downcase}"
    abort "Unlinked #{code.text} at #{doc.url}" unless code.parent["href"] == expected
  end
  page.css(".prose .language-text pre").each do |block|
    block.text.lines.each do |line|
      abort "Unknown command in #{doc.url}: #{line}" unless verbs.include?(line.split.first)
    end
  end
end

# Keep historical URLs, including fragments. An old ID may survive as an alias.
manifest = Pathname("scripts/urls.txt")
previous = manifest.exist? ? manifest.readlines(chomp: true) : []
(previous - urls).each { |url| check_link(url, "/", origin, root, pages) }
# New design headings come from another repository and ship in the generated inventory.
root.join("design/urls.txt").write(urls.grep(%r{^/design/}).sort.join("\n") + "\n")
native = urls.reject { |url| url.match?(%r{^/design/(specs|adr)/}) }
manifest.write((previous | native).sort.join("\n") + "\n")
abort "Duplicate share images" unless cards.map { |c| c[:path] }.uniq.size == cards.size
render_cards(cards) if ARGV.include?("--cards")
puts "Checked #{pages.size} pages, #{paths.size} search entries, 3 feeds, sitemap and #{verbs.size} monitor commands."
