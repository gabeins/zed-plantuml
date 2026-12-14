# PlantUML: Stop Live Preview
#
# Stops the live previews of the current file, in both formats.

stopped=no
for format in png svg; do
  locate_preview "$format"
  if pid=$(running_watcher); then
    kill "$pid"
    stopped=yes
  fi
done

if [ "$stopped" = yes ]; then
  echo "Stopped the live preview of $source_file"
else
  echo "No live preview is running for $source_file"
fi
