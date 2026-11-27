package documents

import (
	"os"
	"path/filepath"
)

func statFile(path string) (int64, error) {
	st, err := os.Stat(path)
	if err != nil {
		return 0, err
	}
	return st.Size(), nil
}

func baseName(path string) string { return filepath.Base(path) }
