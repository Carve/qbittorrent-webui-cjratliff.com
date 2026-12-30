#!/usr/bin/env node
// Brings upstream qBittorrent WebUI changes into this theme while keeping our customizations.
//
//   node tools/upstream-sync.mjs check            report what a newer release would change
//   node tools/upstream-sync.mjs update           merge those changes into the working tree
//
// Options: --ref <tag|branch>   target something other than the latest release (e.g. master)
//          --report <file>      also write the report to a file
//
// Each file is three-way merged: ours, the upstream version we are based on
// (upstream.json), and the target upstream version. Needs only Node and git.

import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_FILE = join(ROOT, "upstream.json");
const config = JSON.parse(readFileSync(CONFIG_FILE, "utf8"));
const CACHE = join(tmpdir(), "qbt-webui-upstream.git");
const EMPTY = Buffer.alloc(0);
// upstream files the theme leaves out on purpose
const removed = new Set(config.removed ?? []);
const THEME_SHEET = "css/cjratliff.css";

const git = (args, { cwd = CACHE, allowFail = false } = {}) => {
    const result = spawnSync("git", args, { cwd: cwd, maxBuffer: 256 * 1024 * 1024 });
    if (result.error)
        throw result.error;
    if (!allowFail && (result.status !== 0))
        throw new Error(`git ${args.join(" ")} failed:\n${result.stderr}`);
    return result;
};

const latestRelease = () => {
    const output = git(["ls-remote", "--tags", "--refs", config.repository, "release-*"], { cwd: ROOT }).stdout.toString();
    // final releases only: betas and release candidates don't match
    const releases = [...output.matchAll(/refs\/tags\/(release-(\d+(?:\.\d+)+))$/gm)]
        .map(([, tag, version]) => ({ tag: tag, version: version }))
        .sort((a, b) => a.version.localeCompare(b.version, "en", { numeric: true }));
    if (releases.length === 0)
        throw new Error("No upstream release tags found");
    return releases.at(-1).tag;
};

const fetchRef = (ref) => {
    if (!existsSync(CACHE))
        git(["init", "--quiet", "--bare", CACHE], { cwd: ROOT });
    git(["fetch", "--quiet", "--depth=1", "--no-tags", config.repository, ref]);
    return git(["rev-parse", "FETCH_HEAD^{commit}"]).stdout.toString().trim();
};

const upstreamFile = (commit, path) => {
    const result = git(["cat-file", "blob", `${commit}:${config.path}/${path}`], { allowFail: true });
    return (result.status === 0) ? result.stdout : null;
};

const isBinary = (buffer) => buffer.includes(0);

// Our copy drops the translation macros and keeps only the source text, so do the
// same to every side of the merge. Line endings are compared as LF.
const normalize = (buffer) => buffer.toString("utf8")
    .replace(/\r\n/g, "\n")
    .replace(/QBT_TR\(([\s\S]*?)\)QBT_TR\[CONTEXT=[^\]]*\]/g, "$1");

const mergeText = (ours, base, theirs, labels) => {
    const dir = mkdtempSync(join(tmpdir(), "qbt-merge-"));
    try {
        const files = [ours, base, theirs].map((content, i) => {
            const file = join(dir, String(i));
            writeFileSync(file, content);
            return file;
        });
        const result = git(["merge-file", "-p", "--diff3", "-L", "ours", "-L", labels.base, "-L", labels.target, ...files], { allowFail: true });
        // exit status is the number of conflicts, or above 127 on error
        if ((result.status === null) || (result.status > 127))
            throw new Error(`git merge-file failed:\n${result.stderr}`);
        return { text: result.stdout.toString("utf8"), conflicts: result.status };
    }
    finally {
        rmSync(dir, { recursive: true, force: true });
    }
};

// Decides what happens to one file that upstream changed. Returns null if nothing to do.
const planFile = (path, base, theirs, labels) => {
    const file = join(ROOT, path);
    const ours = existsSync(file) ? readFileSync(file) : null;

    if (theirs === null) {
        if (ours === null)
            return null;
        const untouched = isBinary(base) ? ours.equals(base) : (normalize(ours) === normalize(base));
        return untouched
            ? { kind: "deleted", path: path, content: null }
            : { kind: "manual", path: path, note: "removed upstream, but we changed it" };
    }

    if (ours === null) {
        if (base !== null)
            return { kind: "manual", path: path, note: "changed upstream, but this theme does not have it" };
        return { kind: "added", path: path, content: isBinary(theirs) ? theirs : Buffer.from(normalize(theirs)) };
    }

    // line merging mangles artwork, so SVGs are handled like other images
    if (path.endsWith(".svg") || isBinary(ours) || isBinary(theirs)) {
        if (ours.equals(theirs))
            return null;
        return ((base !== null) && ours.equals(base))
            ? { kind: "updated", path: path, content: theirs }
            : { kind: "manual", path: path, note: "image differs on both sides" };
    }

    const oursText = normalize(ours);
    const baseText = normalize(base ?? EMPTY);
    const theirsText = normalize(theirs);
    if ((baseText === theirsText) || (oursText === theirsText))
        return null;

    const merged = (oursText === baseText)
        ? { text: theirsText, conflicts: 0 }
        : mergeText(oursText, baseText, theirsText, labels);
    if (merged.text === oursText)
        return null;

    const eol = ours.includes("\r\n") ? "\r\n" : "\n";
    const kind = (merged.conflicts > 0) ? "conflict" : ((oursText === baseText) ? "updated" : "merged");
    return { kind: kind, path: path, conflicts: merged.conflicts, content: Buffer.from(merged.text.replaceAll("\n", eol)) };
};

const buildReport = (plan, target, applied) => {
    const sections = [
        ["conflict", "Conflicts (search for `<<<<<<<`)"],
        ["manual", "Needs a manual look (left unchanged)"],
        ["merged", "Merged with our customizations (review these)"],
        ["added", "New upstream files (check they match the theme)"],
        ["updated", "Updated (we had no changes)"],
        ["deleted", "Deleted"]
    ];
    const lines = [
        `## Upstream WebUI: ${config.ref} → ${target}`,
        "",
        applied ? "Changes have been applied to the working tree." : "Preview only, no files were changed."
    ];
    for (const [kind, title] of sections) {
        const entries = plan.filter((entry) => entry.kind === kind);
        if (entries.length === 0)
            continue;
        lines.push("", `### ${title}: ${entries.length}`, "");
        for (const entry of entries) {
            const detail = entry.note ?? (entry.conflicts ? `${entry.conflicts} conflict(s)` : "");
            lines.push(`- \`${entry.path}\`${detail ? ` (${detail})` : ""}`);
        }
    }
    return `${lines.join("\n")}\n`;
};

const main = () => {
    const [command, ...rest] = process.argv.slice(2);
    const options = {};
    for (let i = 0; i < rest.length; i += 2) {
        if (!["--ref", "--report"].includes(rest[i]) || (rest[i + 1] === undefined))
            throw new Error(`Bad option: ${rest[i]}`);
        options[rest[i].slice(2)] = rest[i + 1];
    }
    if ((command !== "check") && (command !== "update"))
        throw new Error("Usage: node tools/upstream-sync.mjs <check|update> [--ref <ref>] [--report <file>]");

    const apply = command === "update";
    if (apply && git(["status", "--porcelain", "--", ...config.directories], { cwd: ROOT }).stdout.length > 0)
        throw new Error(`Commit or stash your changes in ${config.directories.join(", ")} first`);

    const target = options.ref ?? latestRelease();
    const baseCommit = fetchRef(config.commit);
    const targetCommit = fetchRef(target);

    // CI reads these to name the branch and to flag an unfinished merge
    const output = (name, value) => {
        if (process.env.GITHUB_OUTPUT)
            appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
    };

    if (baseCommit === targetCommit) {
        console.log(`Already up to date with ${config.ref}`);
        output("changed", false);
        return;
    }

    const paths = git(["diff", "--name-only", "--no-renames", "-z", baseCommit, targetCommit, "--",
        ...config.directories.map((dir) => `${config.path}/${dir}`)])
        .stdout.toString().split("\0").filter(Boolean)
        .map((path) => path.slice(config.path.length + 1))
        .filter((path) => !removed.has(path));

    const labels = { base: config.ref, target: target };
    const plan = paths
        .map((path) => planFile(path, upstreamFile(baseCommit, path), upstreamFile(targetCommit, path), labels))
        .filter(Boolean);

    // a file we lack is missed by the diff above if upstream didn't change it, yet new code may need it
    const lacking = git(["ls-tree", "-r", "--name-only", "-z", targetCommit, "--",
        ...config.directories.map((dir) => `${config.path}/${dir}`)])
        .stdout.toString().split("\0").filter(Boolean)
        .map((path) => path.slice(config.path.length + 1))
        .filter((path) => !removed.has(path) && !paths.includes(path) && !existsSync(join(ROOT, path)));
    plan.push(...lacking.map((path) => ({ kind: "manual", path: path, note: "upstream has it, this theme does not" })));

    // pages load the theme by linking its stylesheet, which new upstream pages won't do
    const pages = new Map(readdirSync(join(ROOT, "private"), { recursive: true })
        .map((name) => `private/${name.replaceAll("\\", "/")}`)
        .filter((path) => path.endsWith(".html"))
        .map((path) => [path, readFileSync(join(ROOT, path), "utf8")]));
    for (const { path, content } of plan) {
        if (path.startsWith("private/") && path.endsWith(".html") && content)
            pages.set(path, content.toString("utf8"));
    }
    for (const [path, html] of pages) {
        if (html.includes("css/style.css") && !html.includes(THEME_SHEET))
            plan.push({ kind: "manual", path: path, note: `add a link to ${THEME_SHEET} after its other stylesheets` });
    }

    const report = buildReport(plan, target, apply);
    console.log(report);
    if (options.report)
        writeFileSync(options.report, report);

    if (apply) {
        for (const { path, content } of plan) {
            if (content === undefined)
                continue;
            const file = join(ROOT, path);
            if (content === null) {
                rmSync(file);
                continue;
            }
            mkdirSync(dirname(file), { recursive: true });
            writeFileSync(file, content);
        }
        writeFileSync(CONFIG_FILE, `${JSON.stringify({ ...config, ref: target, commit: targetCommit }, null, 4)}\n`);
    }

    output("changed", true);
    output("target", target);
    output("conflicts", plan.some((entry) => entry.kind === "conflict"));
};

try {
    main();
}
catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
