# Read the actual public HTML so the thumbnail renderer and metadata agree.
# Mega-DOS contributors and OpenAI Codex.
def card_for(page, path, origin, artwork)
  tags = {}
  page.css("meta[content]").each { |meta| tags[meta["name"] || meta["property"]] = meta["content"] }
  schema = JSON.parse(page.at_css('script[type="application/ld+json"]').text)
  name = schema.fetch("name")
  image = schema.fetch("image")
  description = tags.fetch("description")
  valid = schema.fetch("url") == origin + path && tags["og:url"] == origin + path &&
    tags["twitter:card"] == "summary_large_image" &&
    tags["twitter:title"] == tags["og:title"] && tags["og:title"] == page.at_css("title").text &&
    [tags["og:description"], tags["twitter:description"], schema["description"]].all? { |d| d == description } &&
    !description.empty? && tags["og:image:width"] == "1200" && tags["og:image:height"] == "630" &&
    tags["og:image:type"] == "image/png" && !tags["og:image:alt"].to_s.empty? &&
    tags["twitter:image:alt"] == tags["og:image:alt"] &&
    image == tags["og:image"] && image == tags["twitter:image"] &&
    image.start_with?(origin + "/assets/cards/") && File.basename(image).match?(/\A[a-f0-9]{16}\.png\z/)
  abort "Inconsistent share metadata at #{path}" unless valid
  abort "Missing local artwork at #{path}" if artwork && !File.file?("_site#{artwork}")

  home = path == "/"
  {
    path: "_site/assets/cards/#{File.basename(image)}",
    title: home ? "An open-source operating system for x86-64" : name.sub(/\A(?:Spec|ADR) \d+ · /, ""),
    label: home ? "Stage 0 / In development" : tags.fetch("article:section", "Project"),
    home: home, artwork: artwork, hero: !page.at_css(".post-hero").nil?
  }
end

def render_cards(cards)
  IO.popen(["node", "scripts/cards.mjs"], "w") { |io| io.write(JSON.generate(cards)) }
  abort "Card rendering failed" unless $?.success? && cards.all? { |card| File.size?(card[:path]) }
end
