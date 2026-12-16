cargo_v=$(sed -n '/^\[workspace\.package\]/,/^\[/s/^version = "\(.*\)"$/\1/p' Cargo.toml)
npm_v=$(sed -n 's/^  "version": "\(.*\)",$/\1/p' package.json)
cargo_repo=$(sed -n '/^\[workspace\.package\]/,/^\[/s/^repository = "\(.*\)"$/\1/p' Cargo.toml)
npm_repo=$(sed -n '/^  "repository": {$/,/^  }/s/^    "url": "\(.*\)"$/\1/p' package.json)
check_repo() {
  [ -n "$cargo_repo" ] && [ "$npm_repo" = "git+$cargo_repo.git" ] || {
    echo "publish: package.json repository.url is ${npm_repo:-missing}, Cargo.toml repository is ${cargo_repo:-missing}: provenance needs git+<Cargo.toml repository>.git" >&2
    exit 1
  }
}
check_deps() {
  bad_dep=$(awk -v want="=$1" '
    /^\[/ { in_deps = ($0 == "[workspace.dependencies]"); next }
    in_deps && !/^[[:space:]]*#/ && /path[[:space:]]*=[[:space:]]*"crates\// {
      name = $1
      sub(/[[:space:]]*=.*/, "", name)
      v = ""
      if (match($0, /version[[:space:]]*=[[:space:]]*"[^"]*"/)) {
        v = substr($0, RSTART, RLENGTH)
        sub(/^version[[:space:]]*=[[:space:]]*"/, "", v)
        sub(/"$/, "", v)
      }
      if (v != want) {
        printf "%s has %s, expected %s\n", name, (v == "" ? "no version" : v), want
        exit 1
      }
    }
  ' Cargo.toml) || {
    echo "publish: Cargo.toml workspace.dependencies.$bad_dep" >&2
    exit 1
  }
}
if [ -z "$tag" ]; then
  [ -n "$cargo_v" ] && [ "$cargo_v" = "$npm_v" ] || { echo "publish: Cargo.toml has ${cargo_v:-no version}, package.json has ${npm_v:-no version}: one version everywhere" >&2; exit 1; }
  check_deps "$cargo_v"
  check_repo
  echo "publish: Cargo.toml and package.json carry $cargo_v"
  exit 0
fi
case $tag in
v[0-9]*.[0-9]*.[0-9]*) want=${tag#v} ;;
v[0-9]*.[0-9]*) want=${tag#v}.0 ;;
*) echo "publish: $tag is no v<S>.<n>[.<p>] tag" >&2; exit 2 ;;
esac
if [ "$cargo_v" != "$want" ] || [ "$npm_v" != "$want" ]; then
  echo "publish: $tag needs version $want; Cargo.toml has ${cargo_v:-no version}, package.json has ${npm_v:-no version}" >&2
  exit 1
fi
check_deps "$want"
check_repo
