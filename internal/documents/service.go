package documents

import "encoding/base64"

// Info is minimal metadata returned on open.
// Heavy lifting (render, text) stays in pdf.js for MVP.
type Info struct {
	Path string `json:"path"`
	Name string `json:"name"`
	Size int64  `json:"size"`
}

type TOCEntry struct {
	Title string `json:"title"`
	Page  int    `json:"page"`
	Level int    `json:"level"`
}

type Service struct{}

func New() *Service { return &Service{} }

func (s *Service) Open(path string) (Info, error) {
	st, err := statFile(path)
	if err != nil {
		return Info{}, err
	}
	return Info{Path: path, Name: baseName(path), Size: st}, nil
}

func ToBase64(b []byte) string { return base64.StdEncoding.EncodeToString(b) }
