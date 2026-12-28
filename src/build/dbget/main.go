// dbget reads one raw key from a stopped geth datadir's chaindata, like `geth db get` (geth 1.10+), for geth
// versions without the db subcommand (vic-geth v1.0 on go-ethereum 1.9.25). Same output: "key <k>: <v>".
package main

import (
	"encoding/hex"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/syndtr/goleveldb/leveldb"
	"github.com/syndtr/goleveldb/leveldb/opt"
)

func main() {
	if len(os.Args) != 3 {
		fmt.Fprintln(os.Stderr, "usage: dbget <datadir> <0xkey>")
		os.Exit(2)
	}
	key, err := hex.DecodeString(strings.TrimPrefix(os.Args[2], "0x"))
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}
	db, err := leveldb.OpenFile(filepath.Join(os.Args[1], "vic-geth", "chaindata"), &opt.Options{ReadOnly: true, ErrorIfMissing: true})
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	defer db.Close()
	val, err := db.Get(key, nil)
	if err != nil {
		fmt.Fprintln(os.Stderr, err) // "leveldb: not found"
		os.Exit(1)
	}
	fmt.Printf("key %#x: %#x\n", key, val)
}
