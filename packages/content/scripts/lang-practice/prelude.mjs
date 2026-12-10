// The starter each language begins from: the input is already read into `lines`, and a few
// helpers are given. The student writes `solve`, which returns the text to print.

export const PY_HEAD = `import sys


def ints(line):
    return [int(part) for part in line.split()]


def solve(lines):
`;
export const PY_TAIL = `

print(solve(sys.stdin.read().strip("\\n").split("\\n")))
`;

export const GO_HEAD = (imports) => `package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
${imports.map((name) => `\t"${name}"`).join("\n")}${imports.length ? "\n" : ""})

func ints(line string) []int {
	var out []int
	for _, part := range strings.Fields(line) {
		value, _ := strconv.Atoi(part)
		out = append(out, value)
	}
	return out
}

func solve(lines []string) string {
`;
export const GO_TAIL = `}

func main() {
	reader := bufio.NewReader(os.Stdin)
	var lines []string
	for {
		line, err := reader.ReadString('\\n')
		if line != "" || err == nil {
			lines = append(lines, strings.TrimRight(line, "\\r\\n"))
		}
		if err != nil {
			break
		}
	}
	for len(lines) > 0 && lines[len(lines)-1] == "" {
		lines = lines[:len(lines)-1]
	}
	fmt.Println(solve(lines))
	_ = strconv.Itoa
}
`;

export const JAVA_HEAD = `import java.io.*;
import java.util.*;
import java.util.stream.*;

public class Main {
    static int[] ints(String line) {
        String text = line.trim();
        if (text.isEmpty()) return new int[0];
        return Arrays.stream(text.split("\\\\s+")).mapToInt(Integer::parseInt).toArray();
    }

    static String solve(List<String> lines) {
`;
export const JAVA_TAIL = `    }

    public static void main(String[] args) throws IOException {
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        List<String> lines = new ArrayList<>();
        String line;
        while ((line = reader.readLine()) != null) lines.add(line);
        while (!lines.isEmpty() && lines.get(lines.size() - 1).isEmpty()) lines.remove(lines.size() - 1);
        System.out.println(solve(lines));
    }
}
`;

export const CS_HEAD = `using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

public static class Program
{
    static int[] Ints(string line) =>
        line.Split(' ', StringSplitOptions.RemoveEmptyEntries).Select(int.Parse).ToArray();

    static string Solve(string[] lines)
    {
`;
export const CS_TAIL = `    }

    public static void Main()
    {
        var lines = new List<string>();
        string? line;
        while ((line = Console.ReadLine()) != null) lines.Add(line);
        while (lines.Count > 0 && lines[^1] == "") lines.RemoveAt(lines.Count - 1);
        Console.WriteLine(Solve(lines.ToArray()));
    }
}
`;

/** What the student sees before they write anything. */
export const STUB = {
  python: `    # Your code here\n    return ""`,
  go: `\t// Your code here\n\treturn ""`,
  java: `        // Your code here\n        return "";`,
  csharp: `        // Your code here\n        return "";`,
};
