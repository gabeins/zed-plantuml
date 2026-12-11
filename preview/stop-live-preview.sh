# PlantUML: Stop Live Preview
#
# Stops the live preview of the current file.

locate_preview svg

if pid=$(running_watcher); then
  kill "$pid"
  echo "Stopped the live preview of $source_file"
else
  echo "No live preview is running for $source_file"
fi
