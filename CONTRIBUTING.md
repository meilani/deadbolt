# Your first Deadbolt session

[Play the live game](https://meilani.github.io/deadbolt/) · [Controls and rules](README.md) · [Project instructions for Codex](AGENTS.md)

## Get a working copy

1. Sign in to GitHub with your own account. Accept the repository invitation if needed. You can play without write access, but you need permission to push to this repository.
2. Install [GitHub Desktop](https://desktop.github.com/) and sign in. Choose **File → Clone repository → URL**, paste `https://github.com/meilani/deadbolt.git`, pick a local folder and click **Clone**. A clone is a working copy that can exchange changes with GitHub.
3. Open the cloned folder and double-click **index.html**. Press Enter to play. You can refresh this local page to see edits before anyone else does.
4. Open [Codex](https://developers.openai.com/codex/app/), sign in, select the cloned **deadbolt** folder as your project and start a new chat. The folder should contain index.html, js, css, README.md and AGENTS.md. You can work locally without connecting a GitHub plugin.

## First prompt

> I'm new to Codex. Read AGENTS.md and README.md. Don't change anything yet. Explain how one night works, show me where the zombie types and shop live, and tell me how to test a small change locally. Use plain English.

## Try one small change

Tell your teammate which feature you're working on. In GitHub Desktop, select **main**, click **Fetch origin**, then **Pull origin** if offered. Under **Current branch**, choose **New branch** and name it `feature/boarding-hint`. A branch keeps your experiment separate from the live game.

> On this branch, edit titleScreen in js/ui.js to add a short title-screen hint that releasing E cancels boarding. Keep all controls and game rules unchanged. Check that the hint fits, explain what changed and tell me how to preview it. Leave the edits local.

Refresh your local index.html. Check the hint and play through boarding. If something feels wrong, tell Codex what you tried, what you expected and what happened. A screenshot helps.

## Share it when you're happy

1. In GitHub Desktop, review the changed lines. Ask Codex to explain anything unfamiliar. A **commit** saves a named checkpoint on your branch.
2. Write a short summary, commit to your feature branch and choose **Publish branch** or **Push origin**. That uploads your branch to GitHub.
3. Choose **Create Pull Request**. A pull request lets your teammate review the change before it reaches main. Include what changed and how you tested it.
4. After review, merge into **main** when ready to publish. Check [GitHub Actions](https://github.com/meilani/deadbolt/actions) for the Pages deployment, then refresh the live game.

## Working together

- Start each new feature from an updated main. If you already have unfinished edits, stay on your branch and save them first.
- Check the file map in AGENTS.md and split work by feature. Keep index.html, js and css together. Run the browser checks in README.md before sharing a change.
- If Git reports a conflict, keep both copies. Ask Codex to explain both versions and propose a combined edit before committing. Avoid force-pushing.
- Put shared decisions in the repository. For an idea you haven't agreed on, use a GitHub issue. For a lasting project convention, update AGENTS.md. For a new control or game rule, update README.md.

[How Codex reads project instructions](https://developers.openai.com/codex/guides/agents-md/)
