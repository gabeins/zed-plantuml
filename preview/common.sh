# Functions shared by the preview tasks.
#
# `node preview/build.mjs` joins this file with each task script into
# languages/plantuml/tasks.json, after a line that sets `preview_format` to the
# task's format: png or svg. Before running a task, Zed replaces the variables
# ZED_FILE and ZED_STEM with the path and name of the current file.

# Finds the current file and where its preview goes.
# Usage: locate_preview <format: png or svg>
locate_preview() {
  source_file="$ZED_FILE"
  format="$1"
  preview_dir="$(previews_root)/$(path_hash "$source_file")"
  preview_file="$preview_dir/$ZED_STEM.$format"
  watcher_pid_file="$preview_dir/watcher-$format.pid"
  watcher_log_file="$preview_dir/watcher-$format.log"
  mkdir -p "$preview_dir" || exit 1
}

previews_root() {
  if [ -n "$PLANTUML_PREVIEW_DIR" ]; then
    echo "$PLANTUML_PREVIEW_DIR"
  else
    echo "$(first_non_empty "$XDG_CACHE_HOME" "$HOME/.cache")/zed-plantuml"
  fi
}

# Gives each source file its own preview folder, even when two files share a name.
path_hash() {
  printf '%s' "$1" | cksum | cut -d ' ' -f 1
}

# Checks that PlantUML and the Zed CLI are installed, and finds the Zed CLI.
require_tools() {
  if [ -z "$PLANTUML_JAR" ] && ! is_installed plantuml; then
    fail "PlantUML was not found. Install it, or set PLANTUML_JAR to the path of plantuml.jar."
  fi

  zed_cli="$PLANTUML_ZED_CLI"
  if [ -z "$zed_cli" ]; then
    # Linux distributions package the Zed CLI under different names.
    for name in zed zeditor zedit zed-editor; do
      if is_installed "$name"; then
        zed_cli="$name"
        break
      fi
    done
  fi
  if [ -z "$zed_cli" ]; then
    fail "The Zed CLI was not found. Add it to your PATH, or set PLANTUML_ZED_CLI to its path."
  fi
}

# Renders the current file into $preview_file. When the diagram has an error,
# PlantUML still draws an image describing it, and the preview shows that image.
render_preview() {
  render_dir="$preview_dir/render"
  rm -rf "$render_dir"
  mkdir -p "$render_dir" || return 1

  run_plantuml -t"$format" -charset UTF-8 -o "$render_dir" "$source_file"
  plantuml_status=$?

  # PlantUML names the image after the diagram (`@startuml name`) or the file,
  # and adds a number for each further diagram: keep the first image.
  rendered=$(ls "$render_dir"/*."$format" 2>/dev/null | head -n 1)
  if [ -n "$rendered" ]; then
    if [ "$format" = svg ]; then
      use_installed_fonts "$rendered"
      add_background "$rendered"
    fi
    # Overwrite the preview rather than replace it: Zed watches files outside
    # the project by inode, and would stop following a replaced file.
    cat "$rendered" > "$preview_file"
  fi
  rm -rf "$render_dir"

  if [ "$plantuml_status" -eq 0 ]; then
    log "rendered $preview_file"
  else
    log "PlantUML reported an error (exit code $plantuml_status), shown in the preview"
  fi
  [ -n "$rendered" ]
}

run_plantuml() {
  if [ -n "$PLANTUML_JAR" ]; then
    java -Djava.awt.headless=true -jar "$PLANTUML_JAR" "$@"
  else
    plantuml "$@"
  fi
}

# Zed draws SVG text with the fonts it finds, and when a font is missing it may
# fall back to a symbol font. PlantUML asks for Verdana by default, which is
# often not installed. Replace each missing font with the one the system uses
# in its place, which is also the one PlantUML measured the text with; or with
# $PLANTUML_FONT when it is set.
use_installed_fonts() {
  svg="$1"
  if [ -n "$PLANTUML_FONT" ]; then
    edit_file "$svg" "s|font-family=\"[^\"]*\"|font-family=\"$PLANTUML_FONT\"|g"
  elif is_installed fc-match; then
    font_replacements "$svg" > "$svg.sed"
    edit_file "$svg" -f "$svg.sed"
    rm -f "$svg.sed"
  fi
}

# Prints a sed script that replaces each font of an SVG that is not installed.
font_replacements() {
  grep -o 'font-family="[^"]*"' "$1" | sort -u | cut -d '"' -f 2 |
    while IFS= read -r font; do
      installed=$(fc-match -f '%{family[0]}' "$font")
      if [ "$installed" != "$font" ]; then
        echo "s|font-family=\"$font\"|font-family=\"$installed\"|g"
      fi
    done
}

# PlantUML sets the SVG background with CSS, which Zed ignores: the diagram
# would be drawn over the editor theme. Paint the background with a rectangle,
# in the diagram's background colour, white unless the diagram sets one.
add_background() {
  svg="$1"
  color=$(sed -n 's/.*<svg[^>]*background:\(#[0-9A-Fa-f]*\).*/\1/p' "$svg" | head -n 1)
  rectangle="<rect width=\"100%\" height=\"100%\" fill=\"$(first_non_empty "$color" "#FFFFFF")\"/>"
  edit_file "$svg" "s|\(<svg[^>]*>\)|\1$rectangle|"
}

# Opens a file in the current Zed window. `-e` keeps it out of the project
# panel; older versions of the Zed CLI only have `-a`.
open_in_zed() {
  if "$zed_cli" --help 2>/dev/null | grep -q -- '--existing'; then
    "$zed_cli" -e "$1"
  else
    "$zed_cli" -a "$1"
  fi
}

# Prints the process id of the live preview of the current file, if it runs.
running_watcher() {
  pid=$(cat "$watcher_pid_file" 2>/dev/null)
  case "$pid" in
    '' | *[!0-9]*) return 1 ;;
  esac
  # The id may have been reused by another program since. Check that the
  # process still runs one of these task scripts, whose text holds this mark:
  # zed-plantuml-task
  ps -o args= -p "$pid" 2>/dev/null | grep -q 'zed-plantuml-task' || return 1
  echo "$pid"
}

# Applies sed arguments to a file. (`sed -i` differs between Linux and macOS.)
# Usage: edit_file <file> <sed arguments>…
edit_file() {
  file="$1"
  shift
  sed "$@" "$file" > "$file.tmp" && mv -f "$file.tmp" "$file"
}

# Prints its first argument, or the second one if the first is empty.
# The shell's own syntax for default values cannot be used: Zed would resolve
# it in the command, before the shell runs.
first_non_empty() {
  if [ -n "$1" ]; then
    echo "$1"
  else
    echo "$2"
  fi
}

is_installed() {
  command -v "$1" > /dev/null 2>&1
}

log() {
  echo "[$(date +%H:%M:%S)] $*"
}

fail() {
  echo "zed-plantuml: $*" >&2
  exit 1
}
