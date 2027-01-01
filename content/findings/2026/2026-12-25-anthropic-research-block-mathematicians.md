---
title: "Anthropic's research block reached mathematicians who don't work on codes"
slug: "anthropic-research-block-mathematicians"
date: 2026-12-25
niche: "AI & Tech"
tags:
  - "newsletter"
  - "ai policy"
  - "math"
excerpt: "AI Breakfast followed Anthropic's decision to stop public Claude models from helping with AI research, the backlash from Nvidia and others, and the new math filters in Opus 5.6 and Sonnet 5.6."
sources:
  - newsletter: "AI Breakfast"
    sender: "aibreakfast@mail.beehiiv.com"
    subject: "Claude won't help you build its competition"
    gmail_message_id: "1a298c64e65ced18"
    gmail_thread_id: "1a298c64e65ced18"
    url: "https://aibreakfast.beehiiv.com/p/claude-won-t-help-you-build-its-competition"
    date: "2026-12-21T13:24:22+00:00"
    type: "newsletter"
  - newsletter: "AI Breakfast"
    sender: "aibreakfast@mail.beehiiv.com"
    subject: "The “AI wedding” had a human accomplice"
    gmail_message_id: "1a2af61a9f501aae"
    gmail_thread_id: "1a2af61a9f501aae"
    url: "https://aibreakfast.beehiiv.com/p/the-ai-wedding-had-a-human-accomplice"
    date: "2026-12-25T22:45:42+00:00"
    type: "newsletter"
image: /images/findings/anthropic-research-block-mathematicians/header.svg
imageDark: /images/findings/anthropic-research-block-mathematicians/header-dark.svg
imageAlt: "Illustration of a gate labelled research filters with a lowered striped barrier, turning away cards marked geometry and number theory, while a card marked coursework passes through on the other side"
---

Two AI Breakfast issues this week, on 21 and 25 December, covered a decision by Anthropic that upset a lot of people who build and study AI, and then a second limit that reached mathematicians.

## The decision

<figure class="float-right">
  <img class="themeLight" src="/images/findings/anthropic-research-block-mathematicians/timeline.svg" alt="Timeline with two entries: on 21 December, public Claude models will stop helping people build better large language models; on 25 December, Opus 5.6 and Sonnet 5.6 ship with filters that often refuse some math research" width="640" height="860" loading="lazy" decoding="async" />
  <img class="themeDark" src="/images/findings/anthropic-research-block-mathematicians/timeline-dark.svg" alt="Timeline with two entries: on 21 December, public Claude models will stop helping people build better large language models; on 25 December, Opus 5.6 and Sonnet 5.6 ship with filters that often refuse some math research" width="640" height="860" loading="lazy" decoding="async" />
  <figcaption>Two Anthropic decisions, four days apart.</figcaption>
</figure>

On 21 December, AI Breakfast reported that Anthropic will stop its public Claude models from helping people build better large language models, while keeping that ability for itself. Anthropic's stated fear is that breakthroughs could spread too fast to control and help China catch up.

The argument is about compute multipliers, the algorithmic efficiency gains that let a given pile of chips train a better model. Anthropic's line on them, quoted by the newsletter: "Once shared, they cannot be recalled." Anthropic wants laws that bind every frontier developer, with waiting periods of perhaps 60 to 90 days and government authority to block a training run or a release. It is also delaying its own next major pretraining run by at least six weeks and testing a 14-day waiting period before pointing new frontier models at capabilities research.

## The backlash

The weekend went badly for Anthropic, according to the newsletter. Per Axios, Nvidia posted on Saturday night that "Trying to restrict research confuses us," attached a clip of Jensen Huang on open source, and cleared 1.3 million views in eight hours. Hugging Face CEO Clément Delangue called it "a very bad decision that makes the world much more unsafe." Someone shipped MIT + NO CLAUDE, an MIT license with a carve-out excluding Anthropic and its crawlers, and it cleared 12,000 stars. TechCrunch asked whether this is safety or competitive moat-building. Anthropic had not responded to Axios as of Sunday morning.

## Then the math filters

On 25 December, AI Breakfast reported that Claude Opus 5.6 and Sonnet 5.6 shipped on Monday with new filters meant to stop anyone from using them to break encryption. Anthropic's own documentation says research in cryptography, number theory, complexity theory and quantum algorithms is "often refused," and that this includes "some benign research that seems unrelated to cryptography." Coursework and applied math should work as usual.

<figure class="float-left">
  <img class="themeLight" src="/images/findings/anthropic-research-block-mathematicians/quote.svg" alt="Quote card: Daniel Litt called it absolutely absurd" width="640" height="394" loading="lazy" decoding="async" />
  <img class="themeDark" src="/images/findings/anthropic-research-block-mathematicians/quote-dark.svg" alt="Quote card: Daniel Litt called it absolutely absurd" width="640" height="394" loading="lazy" decoding="async" />
  <figcaption>Daniel Litt, a Toronto mathematician, on a geometry question being bumped to the older Opus 5.5.</figcaption>
</figure>

Researchers hit the wall within hours. Toronto mathematician Daniel Litt called it "absolutely absurd" when a geometry question got bumped to the older Opus 5.5. MIT's Ryan Williams said "nothing even remotely related to my work" gets through. Jasper Dekoninck of ETH Zurich said a preliminary run on the MathArena benchmark had the model refusing half the questions.

The newsletter noted that the fear behind the filter is legitimate: OpenAI and Anthropic models found weaknesses in widely used cryptography earlier this month. Still, more than 280 people have signed a cryptographers' open letter asking both labs for access, and the new filters widen the fight to people who don't work on codes at all. Anthropic says it would rather start too strict and loosen up, with no timeline. AI Breakfast's practical tip: if you do math for a living, Opus 5.5 refuses less of it.

## Why it matters

For anyone who relies on these models for technical work, the lesson is to check which model version you are on and what it will refuse. A filter built for one risk can catch unrelated questions, and the older version may be the one that answers. It is also worth watching whether limits like these are written by the labs alone or by rules that apply to every lab, since that was the question behind much of the backlash.

Source: AI Breakfast, issues of 21 and 25 December 2026.
