//go:build js

package main

import (
	"encoding/json"
	"syscall/js"
)

func main() {
	js.Global().Set("witnessGo", js.FuncOf(func(_ js.Value, args []js.Value) any {
		input, answer := args[0].String(), args[1]
		// On its own goroutine: the page's thread must stay free for timers.
		go func() {
			out, err := json.Marshal(run(input))
			if err != nil {
				out = []byte(`{"problem":"The answer could not be read."}`)
			}
			answer.Invoke(string(out))
		}()
		return nil
	}))
	js.Global().Get("witnessGoReady").Invoke()
	select {}
}
