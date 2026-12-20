"""Bash コマンドの実行前に、運用ルール(CLAUDE.md)に反する git 操作を拒否する。

終了コード 2 で終わると Claude Code はコマンドを実行せず、標準エラーの内容を Claude に返す。
"""
import json
import os
import re
import shlex
import subprocess
import sys

BRANCH_NAME = re.compile(r"(feature|fix|docs|chore)/[1-9][0-9]*-[a-z0-9]+(-[a-z0-9]+)*")
HEREDOC = re.compile(r"<<-?\s*(['\"]?)(\w+)\1([^\n]*)\n.*?\n\s*\2(?=\s|\)|$)", re.S)
SEPARATORS = set(";&|()\n")


def deny(reason):
    print("運用ルール違反: " + reason + "(CLAUDE.md を参照)", file=sys.stderr)
    sys.exit(2)


def split_commands(command):
    """コマンド文字列を、; && | 改行などで区切った単語の列に分ける。"""
    text = HEREDOC.sub(r"\3", command.replace("\\\n", " "))
    lexer = shlex.shlex(text, posix=True, punctuation_chars=";&|()\n")
    lexer.whitespace = " \t\r"
    lexer.whitespace_split = True
    lexer.commenters = ""
    words = []
    for token in lexer:
        if set(token) <= SEPARATORS:
            if words:
                yield words
            words = []
        else:
            words.append(token)
    if words:
        yield words


def current_branch(directory):
    result = subprocess.run(
        ["git", "-C", directory, "symbolic-ref", "--short", "-q", "HEAD"],
        capture_output=True, text=True,
    )
    return result.stdout.strip()


def check_name(name):
    if name != "main" and not BRANCH_NAME.fullmatch(name):
        deny("ブランチ名「%s」は使えません。feature|fix|docs|chore/イシュー番号-英語の説明 にしてください" % name)


def value_after(args, flags):
    for index, arg in enumerate(args[:-1]):
        if arg in flags:
            return args[index + 1]
    return None


def check_push(args, branch):
    positional = []
    skip = False
    for arg in args:
        if skip:
            skip = False
        elif arg in ("-o", "--push-option", "--repo", "--receive-pack"):
            skip = True
        elif arg.startswith("--force") and arg != "--force-if-includes":
            deny("強制プッシュは禁止です")
        elif arg in ("--all", "--mirror", "--branches"):
            deny("%s は main も更新するため禁止です" % arg)
        elif re.fullmatch(r"-[a-zA-Z]*f[a-zA-Z]*", arg):
            deny("強制プッシュは禁止です")
        elif not arg.startswith("-") and not re.match(r"\d*[<>]", arg):
            positional.append(arg)

    refspecs = positional[1:]
    if not refspecs and "--tags" not in args and branch == "main":
        deny("main を直接プッシュすることは禁止です")
    for refspec in refspecs:
        if refspec.startswith("+"):
            deny("強制プッシュは禁止です")
        if refspec == ":" or "*" in refspec:
            deny("複数ブランチをまとめてプッシュすることは禁止です")
        target = refspec.split(":")[-1]
        if target in ("HEAD", "@"):
            target = branch
        if target in ("main", "heads/main", "refs/heads/main"):
            deny("main への直接プッシュや削除は禁止です")


def check_branch_command(args):
    read_only = ("-d", "-D", "--delete", "-l", "--list", "-a", "--all", "-r", "--remotes",
                 "--contains", "--no-contains", "--merged", "--no-merged", "--points-at",
                 "--show-current", "--unset-upstream", "--edit-description", "--format", "--sort")
    if any(a.split("=")[0] in read_only or a.startswith(("-u", "--set-upstream-to")) for a in args):
        return
    names = [a for a in args if not a.startswith("-") and not re.match(r"\d*[<>]", a)]
    if not names:
        return
    renaming = any(a in ("-m", "-M", "-c", "-C", "--move", "--copy") for a in args)
    check_name(names[-1] if renaming else names[0])


def check_git(args, directory, branch):
    """git の1回分を検査し、実行後にいるはずのブランチを返す。"""
    if not args:
        return branch
    action, rest = args[0], args[1:]
    if action == "commit" and branch == "main":
        deny("main への直接コミットは禁止です。作業ブランチを作ってください")
    elif action == "push":
        check_push(rest, branch)
    elif action == "branch":
        check_branch_command(rest)
    elif action in ("switch", "checkout", "worktree"):
        create = {"switch": ("-c", "-C", "--create", "--force-create", "--orphan"),
                  "checkout": ("-b", "-B", "--orphan"),
                  "worktree": ("-b", "-B")}[action]
        new = value_after(rest, create)
        if new:
            check_name(new)
            return branch if action == "worktree" else new
        if action != "worktree" and "--" not in rest:
            names = [a for a in rest if not a.startswith("-")]
            if names and (names[0] == "main" or BRANCH_NAME.fullmatch(names[0])):
                return names[0]
    return branch


def main():
    data = json.load(sys.stdin)
    command = data.get("tool_input", {}).get("command", "")
    directory = data.get("cwd") or os.getcwd()
    try:
        commands = list(split_commands(command))
    except ValueError:
        if re.search(r"\bgit\b.*\b(commit|push|branch|switch|checkout)\b", command, re.S):
            deny("コマンドを解析できません。単純な形に分けて実行してください")
        return

    branches = {}
    for words in commands:
        while words and (re.match(r"\w+=", words[0]) or words[0] in ("env", "command", "sudo", "time")):
            words = words[1:]
        if not words:
            continue
        program = os.path.basename(words[0])
        if program == "cd" and len(words) > 1:
            directory = os.path.join(directory, os.path.expanduser(words[1]))
        elif program == "gh" and "merge" in words and "--admin" in words:
            deny("--admin を使ったマージは禁止です")
        elif program == "git":
            args, target = words[1:], directory
            while args and args[0].startswith("-"):
                if args[0] in ("-C", "-c", "--git-dir", "--work-tree") and len(args) > 1:
                    if args[0] == "-C":
                        target = os.path.join(target, os.path.expanduser(args[1]))
                    args = args[2:]
                else:
                    args = args[1:]
            if target not in branches:
                branches[target] = current_branch(target)
            branches[target] = check_git(args, target, branches[target])


if __name__ == "__main__":
    main()
