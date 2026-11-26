// IPC delivers Remotion's normal Ctrl+C cleanup on Windows as well as Unix.
process.on("message", (message) => {
    if (message !== "cancel") return;
    if (!process.emit("SIGINT")) process.exit(130);
});

require("../../node_modules/@remotion/cli/remotion-cli.js");
