# Rewriting blocks' history before the GitLab mirror goes public

Old commits carry a private client's name (Nov 19-20 fixtures, mockups and docs) and home paths inside committed
Xcode and SwiftPM build output. drover's leak check only reads new pushes, so the history is scrubbed once, by the
owner, before the GitLab project is made public (npm adds provenance only for a public project). The lane that
wrote this never rewrites, force-pushes or re-tags.

`scripts/history-scrub.sh <clone>` takes a fresh `git clone --mirror` and refuses anything else (a checkout, or a bare
repo that is no fresh mirror clone, so never the forge itself). It drops the build output the old Xcode builds
committed (out, debug, .lock, .buildSystem_debug, CACHEDIR.TAG, manifest.pif and workspace-state.json, at the root and
in the swift folder), replaces each name in `$DROVER_PRIVATE_NAMES` (one a line) with `client` and each home path with
`/Users/user` or `/home/user` in every blob and every commit and tag message, moves each tag to its rewritten commit
under the same name and prints `<tag> <old sha> -> <new sha>`. Then it reads every object of the rewritten history
(blobs, trees, commits with their authors, tags) for the patterns `drover hygiene check` uses and exits 1 on any hit,
naming the pattern and the object, never the value. It never pushes. `sh scripts/history-scrub.test.sh` runs it on
a throwaway repo.

## The owner's steps

1. Pause the fleet and let in-flight lanes land: the rewrite drops every open lane branch. Wait until `waiting`
   lists no open PR.

   ```sh
   drover pause blocks
   drover waiting blocks
   ```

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

4. Re-check the issues, PR bodies, comments and history.

   ```sh
   drover hygiene scan blocks
   ```

5. Make the GitLab project public and set `public = true` on the GitLab mirror in fleet.toml, so drover's leak
   check reads every later push.

   ```sh
   curl -sf -X PUT -H "PRIVATE-TOKEN: $GITLAB_TOKEN" "https://gitlab.com/api/v4/projects/guyjrt%2Fblocks?visibility=public"
   ```

6. Resume the fleet.

   ```sh
   drover resume blocks
   ```
