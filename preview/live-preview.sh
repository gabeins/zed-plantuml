# PlantUML: Live Preview
#
# Renders the current file as an SVG and opens it, then renders it again each
# time the file changes. Zed's image viewer does not reload images, but its SVG
# preview (the eye icon) follows the file.
#
# The watcher runs in the background, so that the task and its terminal end at
# once. It stops when Zed exits, when the file is deleted, or with the task
# "PlantUML: Stop Live Preview".

# Re-renders the preview whenever the current file changes.
# Usage: watch_source_file <id of the Zed process, or nothing>
watch_source_file() {
  zed_pid="$1"
  last_seen=$(cksum < "$source_file")

  while sleep 1; do
    [ -f "$source_file" ] || return
    if [ -n "$zed_pid" ] && ! kill -0 "$zed_pid" 2>/dev/null; then
      return
    fi

    current=$(cksum < "$source_file")
    if [ "$current" != "$last_seen" ]; then
      last_seen="$current"
      render_preview
    fi
  done
}

start_watcher() {
  zed_pid=$(zed_process_id)
  (
    trap 'rm -f "$watcher_pid_file"' EXIT
    trap 'exit 0' TERM
    trap '' HUP INT # Outlive the terminal of the task.
    watch_source_file "$zed_pid"
  ) < /dev/null >> "$watcher_log_file" 2>&1 &
  echo "$!" > "$watcher_pid_file"
}

# Prints the id of the Zed process, which runs the task's shell, if it is found.
zed_process_id() {
  if ps -o args= -p "$PPID" 2>/dev/null | grep -qi 'zed'; then
    echo "$PPID"
  fi
}

locate_preview svg
require_tools

if running_watcher > /dev/null; then
  [ -f "$preview_file" ] || render_preview
  open_in_zed "$preview_file"
  exit 0
fi

render_preview || exit 1
start_watcher
open_in_zed "$preview_file"
echo "Watching $source_file, log: $watcher_log_file"
