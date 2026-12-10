package categories

import (
	"context"
	"database/sql"
	"strings"
	"time"

	"github.com/google/uuid"

	"daystack/internal/apperr"
)

type Category struct {
	ID         string `json:"id"`
	Name       string `json:"name"`
	Kind       string `json:"kind"`
	Icon       string `json:"icon"`
	Color      string `json:"color"`
	IsSystem   bool   `json:"isSystem"`
	IsArchived bool   `json:"isArchived"`
	SortOrder  int    `json:"sortOrder"`
}

type Input struct {
	Name  string `json:"name"`
	Kind  string `json:"kind"`
	Icon  string `json:"icon,omitempty"`
	Color string `json:"color,omitempty"`
}

type Service struct {
	db *sql.DB
}

func New(db *sql.DB) *Service { return &Service{db: db} }

func (s *Service) List(ctx context.Context, kind string) ([]Category, error) {
	q := `SELECT id, name, kind, COALESCE(icon,''), color, is_system, is_archived, sort_order
	      FROM categories WHERE is_archived = 0`
	args := []any{}
	if kind != "" {
		q += ` AND kind = ?`
		args = append(args, kind)
	}
	q += ` ORDER BY kind, sort_order, name`

	rows, err := s.db.QueryContext(ctx, q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []Category{}
	for rows.Next() {
		var c Category
		var system, archived int
		if err := rows.Scan(&c.ID, &c.Name, &c.Kind, &c.Icon, &c.Color, &system, &archived, &c.SortOrder); err != nil {
			return nil, err
		}
		c.IsSystem = system == 1
		c.IsArchived = archived == 1
		out = append(out, c)
	}
	return out, rows.Err()
}

func (s *Service) Create(ctx context.Context, in Input) (Category, error) {
	if strings.TrimSpace(in.Name) == "" {
		return Category{}, apperr.New("category_name_required", "category name is required")
	}
	if in.Kind != "income" && in.Kind != "expense" && in.Kind != "transfer" {
		return Category{}, apperr.New("category_kind_invalid", "invalid category kind")
	}
	color := in.Color
	if color == "" {
		color = "#64748b"
	}
	id := uuid.NewString()
	_, err := s.db.ExecContext(ctx, `INSERT INTO categories
		(id, name, kind, icon, color, is_system, is_archived, sort_order, created_at)
		VALUES (?, ?, ?, ?, ?, 0, 0, 100, ?)`,
		id, strings.TrimSpace(in.Name), in.Kind, nullIfEmpty(in.Icon), color,
		time.Now().UTC().Format(time.RFC3339))
	if err != nil {
		if strings.Contains(err.Error(), "UNIQUE") {
			return Category{}, apperr.New("category_duplicate", "category name already exists")
		}
		return Category{}, err
	}
	return s.get(ctx, id)
}

func (s *Service) SetArchived(ctx context.Context, id string, archived bool) error {
	flag := 0
	if archived {
		flag = 1
	}
	res, err := s.db.ExecContext(ctx, `UPDATE categories SET is_archived = ? WHERE id = ? AND is_system = 0`, flag, id)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return apperr.New("category_not_found", "category not found or is a system category")
	}
	return nil
}

func (s *Service) get(ctx context.Context, id string) (Category, error) {
	var c Category
	var system, archived int
	err := s.db.QueryRowContext(ctx, `SELECT id, name, kind, COALESCE(icon,''), color, is_system, is_archived, sort_order
		FROM categories WHERE id = ?`, id).
		Scan(&c.ID, &c.Name, &c.Kind, &c.Icon, &c.Color, &system, &archived, &c.SortOrder)
	if err != nil {
		return Category{}, err
	}
	c.IsSystem = system == 1
	c.IsArchived = archived == 1
	return c, nil
}

func nullIfEmpty(s string) any {
	if strings.TrimSpace(s) == "" {
		return nil
	}
	return s
}
