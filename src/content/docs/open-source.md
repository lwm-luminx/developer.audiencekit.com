---
title: Open-source libraries
description: The MIT-licensed Ruby and Rust libraries Love Wins Media builds alongside AudienceKit (graph_query, retcon, diverse_shuffle, velvet-align), what each does and how to install it.
---

Alongside AudienceKit, Love Wins Media publishes general-purpose libraries that have nothing AudienceKit-specific in them. Unlike the [SDKs](/licensing/), these are **open source under the MIT License**: use them in any project, with any database or service, and fork them freely. Every project and its full docs are also listed at [lwm-luminx.github.io](https://lwm-luminx.github.io/) and on [audiencekit.com/open-source](https://audiencekit.com/open-source/).

| Library | What it's for | Install | License |
| --- | --- | --- | --- |
| [graph_query](#graph_query) | Graph traversals and Cypher queries for Active Record on PostgreSQL | [RubyGems](https://rubygems.org/gems/graph_query) | MIT |
| [retcon](#retcon) | VCS-style history, proposals and reverts for Active Record | [RubyGems](https://rubygems.org/gems/retcon) | MIT |
| [diverse_shuffle](#diverse_shuffle) | A seeded shuffle where neighbouring songs aren't too alike | [RubyGems](https://rubygems.org/gems/diverse_shuffle) | MIT |
| [velvet-align](#velvet-align) | Syllable-level lyric timing from audio you own, on your own Mac | [crates.io](https://crates.io/crates/velvet-align) | MIT |

## graph_query

Graph traversals and Cypher queries for Active Record on PostgreSQL. Declare edges on your models from the associations they already have, then walk them in a Ruby chain, a Cypher-style pattern or a Cypher query, and get Active Record relations back. Every walk is one recursive CTE, so nothing has to be installed in the database (no Apache AGE, no extension): it runs on Heroku Postgres, RDS, Supabase or your laptop. AudienceKit's API uses it.

```ruby
gem 'graph_query'
```

```ruby
class Locale < ApplicationRecord
  has_many :children, class_name: 'Locale', foreign_key: :parent_id
  has_many :venues

  graph_edge :contains, association: :children
  graph_edge :has_venue, association: :venues
end

washington = Locale.where(name: 'Washington')
# Every bar in the state, still a relation:
washington.traverse(:contains, depth: 0..).traverse(:has_venue)
  .where(kind: 'bar').order(:name)
```

- Edges from associations, join models or SQL; walks of any depth, in either direction, with node and edge filters.
- `GraphQuery.match` patterns and `GraphQuery.cypher` queries, plus batched GraphQL fields backed by walks.
- RBS and Sorbet type signatures included. Ruby 4.0 or later.

[Docs](https://lwm-luminx.github.io/graph_query/) · [Source](https://github.com/lwm-luminx/graph_query) · [RubyGems](https://rubygems.org/gems/graph_query)

## retcon

Retroactive continuity for Active Record: change the past without breaking the story. retcon adds a VCS-style layer to Active Record on PostgreSQL, so many people can edit shared records with full attribution, and damage (bad deletes, misinformation, bad actors) can be repaired without losing the good work that came after it.

```ruby
gem 'retcon'
```

```ruby
class Venue < ApplicationRecord
  include Retcon::Model
end

Retcon.as(current_user) { venue.update!(name: 'The Eagle') }          # an attributed, applied changeset

proposal = Retcon.propose(actor: member) { |p| p.update(venue, phone: '555-0100') }
proposal.apply!(committer: reviewer)                                    # or reject!, withdraw!, amend!

Retcon.revert_actor(vandal, actor: staff)                               # drops their changes, keeps later work
```

- Field-level history tables are the source of truth; live tables stay fast as a projection written in the same transaction.
- Proposals reviewed before they apply, like pull requests, with field-level conflicts.
- Tombstones instead of lost rows, drift detection for writes made outside retcon, and redaction for privacy requests.
- Ruby 3.3 or later.

[Guide](https://lwm-luminx.github.io/retcon/) · [Source](https://github.com/lwm-luminx/retcon) · [RubyGems](https://rubygems.org/gems/retcon)

## diverse_shuffle

A seeded shuffle where neighbouring songs aren't too alike. Give it songs, how far apart pairs of tracks are (cosine distances from your vector store, say) and which attributes they share (voice, era, show), plus hard rules over those: how far a song must be from the songs just before it, how many of a window may share an attribute, how many songs must pass before an attribute comes back. It places every song, in the same order for the same seed.

The work runs in Rust as a native extension, with a pure-Ruby engine that gives exactly the same result where the extension isn't built. On a 500-song pool with six rules, the Rust engine places every song in about 40 to 55 ms.

Precompiled gems cover Linux and macOS on x86_64 and ARM; elsewhere the source gem builds the extension with a Rust toolchain, or falls back to the Ruby engine.

```ruby
gem 'diverse_shuffle'
```

- Three modes: `:greedy`, `:mmr` (maximal marginal relevance) and `:dpp` (determinantal point process).
- Vector-distance and shared-attribute rules that loosen in levels when nothing else fits, and report how far they loosened.
- Ruby 3.4 or later.

[Docs](https://lwm-luminx.github.io/diverse_shuffle/) · [Source](https://github.com/lwm-luminx/diverse_shuffle) · [RubyGems](https://rubygems.org/gems/diverse_shuffle)

## velvet-align

Times a song's lyrics syllable by syllable, for sing-along captions. It runs on the venue's own Mac with an audio file the venue owns: Demucs separates the vocal stem, a wav2vec2 CTC model aligns the words to it, and each line gets a confidence score. Nothing runs on a server and no audio leaves the Mac. Velvet and Arbiter call it through its C ABI; anyone can use the CLI or the Rust crate, and its output (`velvet-syllables/1`) is plain JSON other players can read.

```sh
cargo install velvet-align
```

- A CLI, a Rust library and a C ABI (static and dynamic libraries plus a header).
- Models run locally on ONNX Runtime and download on first use; no models, audio or lyrics ship in the crate.
- Also computes Chromaprint-compatible audio fingerprints in process.

[Docs](https://lwm-luminx.github.io/velvet-align/) · [Source](https://github.com/lwm-luminx/velvet-align) · [crates.io](https://crates.io/crates/velvet-align) · [docs.rs](https://docs.rs/velvet-align)

## Contributing

Issues and pull requests are welcome on each library's repository. Security reports go through our [contact form](/contact/).
