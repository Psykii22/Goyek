package annot

import (
	"database/sql"

	_ "modernc.org/sqlite"
)

// Highlight uses PDF coordinates: page is 1-based, rect in PDF points.
type Highlight struct {
	Doc   string `json:"doc"`
	Page  int    `json:"page"`
	X0    float64 `json:"x0"`
	Y0    float64 `json:"y0"`
	X1    float64 `json:"x1"`
	Y1    float64 `json:"y1"`
	Text  string `json:"text"`
	Color string `json:"color"`
}

type Store struct{ db *sql.DB }

func Open(path string) (*Store, error) {
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}
	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS highlights(
		doc TEXT, page INTEGER, x0 REAL, y0 REAL, x1 REAL, y1 REAL,
		text TEXT, color TEXT)`)
	if err != nil {
		return nil, err
	}
	return &Store{db: db}, nil
}

func (s *Store) Add(h Highlight) error {
	_, err := s.db.Exec(`INSERT INTO highlights(doc,page,x0,y0,x1,y1,text,color)
		VALUES(?,?,?,?,?,?,?,?)`, h.Doc, h.Page, h.X0, h.Y0, h.X1, h.Y1, h.Text, h.Color)
	return err
}

func (s *Store) List(doc string) ([]Highlight, error) {
	rows, err := s.db.Query(`SELECT doc,page,x0,y0,x1,y1,text,color FROM highlights
		WHERE doc=? ORDER BY page`, doc)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Highlight
	for rows.Next() {
		var h Highlight
		if err := rows.Scan(&h.Doc, &h.Page, &h.X0, &h.Y0, &h.X1, &h.Y1, &h.Text, &h.Color); err != nil {
			return nil, err
		}
		out = append(out, h)
	}
	return out, nil
}
