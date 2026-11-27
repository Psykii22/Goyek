package library

import (
	"database/sql"
	"time"

	_ "modernc.org/sqlite"
)

type Record struct {
	Path      string    `json:"path"`
	LastPage  int       `json:"lastPage"`
	Zoom      float64   `json:"zoom"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type Mark struct {
	Doc  string  `json:"doc"`
	Name string  `json:"name"`
	Page int     `json:"page"`
	X    float64 `json:"x"`
	Y    float64 `json:"y"`
}

type Bookmark struct {
	Doc   string `json:"doc"`
	Title string `json:"title"`
	Page  int    `json:"page"`
}

type Store struct{ db *sql.DB }

func Open(path string) (*Store, error) {
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}
	s := &Store{db: db}
	if err := s.migrate(); err != nil {
		return nil, err
	}
	return s, nil
}

func (s *Store) migrate() error {
	_, err := s.db.Exec(`CREATE TABLE IF NOT EXISTS positions(
		path TEXT PRIMARY KEY, page INTEGER, zoom REAL, updated_at DATETIME);
		CREATE TABLE IF NOT EXISTS marks(
		doc TEXT, name TEXT, page INTEGER, x REAL, y REAL,
		PRIMARY KEY(doc,name));
		CREATE TABLE IF NOT EXISTS bookmarks(
		doc TEXT, title TEXT, page INTEGER);`)
	return err
}

func (s *Store) SavePosition(path string, page int, zoom float64) error {
	_, err := s.db.Exec(`INSERT INTO positions(path,page,zoom,updated_at)
		VALUES(?,?,?,CURRENT_TIMESTAMP)
		ON CONFLICT(path) DO UPDATE SET page=excluded.page, zoom=excluded.zoom,
		updated_at=CURRENT_TIMESTAMP`, path, page, zoom)
	return err
}

func (s *Store) Recent(limit int) ([]Record, error) {
	if limit <= 0 {
		limit = 20
	}
	rows, err := s.db.Query(`SELECT path,page,zoom,updated_at FROM positions
		ORDER BY updated_at DESC LIMIT ?`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Record
	for rows.Next() {
		var r Record
		if err := rows.Scan(&r.Path, &r.LastPage, &r.Zoom, &r.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, nil
}

func (s *Store) SetMark(doc, name string, page int, x, y float64) error {
	_, err := s.db.Exec(`INSERT INTO marks(doc,name,page,x,y) VALUES(?,?,?,?,?)
		ON CONFLICT(doc,name) DO UPDATE SET page=excluded.page,x=excluded.x,y=excluded.y`,
		doc, name, page, x, y)
	return err
}

func (s *Store) GetMark(doc, name string) (Mark, error) {
	var m Mark
	err := s.db.QueryRow(`SELECT doc,name,page,x,y FROM marks WHERE doc=? AND name=?`,
		doc, name).Scan(&m.Doc, &m.Name, &m.Page, &m.X, &m.Y)
	return m, err
}

func (s *Store) AddBookmark(doc, title string, page int) error {
	_, err := s.db.Exec(`INSERT INTO bookmarks(doc,title,page) VALUES(?,?,?)`, doc, title, page)
	return err
}

func (s *Store) ListBookmarks(doc string) ([]Bookmark, error) {
	rows, err := s.db.Query(`SELECT doc,title,page FROM bookmarks WHERE doc=? ORDER BY page`, doc)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Bookmark
	for rows.Next() {
		var b Bookmark
		if err := rows.Scan(&b.Doc, &b.Title, &b.Page); err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, nil
}
