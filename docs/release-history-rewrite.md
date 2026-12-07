# Rewriting blocks' history before the GitLab mirror goes public

Old commits carry a private client's name (Nov 19-20 fixtures, mockups and docs) and home paths inside committed
Xcode and SwiftPM build output. The leak check only reads new pushes, so the history is scrubbed once, by the
owner, before the GitLab project is made public (npm adds provenance only for a public project). The lane that
wrote this never rewrites, force-pushes or re-tags.

`scripts/history-scrub.sh <clone>` takes a fresh `git clone --mirror` and refuses anything else (a checkout, or a bare
repo that is no fresh mirror clone, so never the forge itself). It drops the build output the old Xcode builds
committed (out, debug, .lock, .buildSystem_debug, CACHEDIR.TAG, manifest.pif and workspace-state.json, at the root and
in the swift folder), replaces each name in the private-names variable (one a line) with `client` and each home path with
`/Users/user` or `/home/user` in every blob and every commit and tag message, moves each tag to its rewritten commit
under the same name and prints `<tag> <old sha> -> <new sha>`. Then it reads every object of the rewritten history
(blobs, trees, commits with their authors, tags) for the patterns the leak check uses and exits 1 on any hit,
naming the pattern and the object, never the value. It never pushes. `sh scripts/history-scrub.test.sh` runs it on
a throwaway repo.

## The owner's steps

1. Pause the CI pipeline's work queue for this repo and let in-flight branches land: the rewrite drops every open
   branch. Wait until it lists no open PR.

2. Mirror-clone the forge (`--no-local`: git-filter-repo refuses a hard-linked local clone) and run the script with
   the fleet's private names. A non-zero exit means a hit is left: push nothing.

   ```sh
   git clone --mirror --no-local <forge> blocks-scrub
   DROVER_PRIVATE_NAMES='<one private name a line>' sh scripts/history-scrub.sh blocks-scrub
   ```

3. Push the result with force to the forge, then to the GitLab mirror with CI skipped, so the re-cut tags start no
   publish pipeline. GitLab refuses a force push to a protected branch: allow it on `main` and `staging` for the push
   and take it back after.

   ```sh
   git -C blocks-scrub push --force --mirror <forge>
   git -C blocks-scrub push --force --mirror -o ci.skip <gitlab-url>
   ```

4. Re-check the issues, PR bodies, comments and history with the leak check's full scan.

5. Make the GitLab project public and mark the GitLab mirror public in the CI pipeline's config, so the leak check
   reads every later push.

   ```sh
   curl -sf -X PUT -H "PRIVATE-TOKEN: $GITLAB_TOKEN" "https://gitlab.com/api/v4/projects/guyjrt%2Fblocks?visibility=public"
   ```

6. Resume the CI pipeline's work queue for this repo.
