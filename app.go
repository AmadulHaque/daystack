package main

import (
	"context"
	"encoding/json"
	"time"

	"daystack/internal/accounts"
	"daystack/internal/categories"
	"daystack/internal/ledger"
	"daystack/internal/settings"
	"daystack/internal/store"
)

type App struct {
	store      *store.Store
	accounts   *accounts.Service
	ledger     *ledger.Service
	categories *categories.Service
	settings   *settings.Service
}

func newApp(st *store.Store) *App {
	return &App{
		store:      st,
		accounts:   accounts.New(st.DB),
		ledger:     ledger.New(st.DB),
		categories: categories.New(st.DB),
		settings:   settings.New(st.DB),
	}
}

func (a *App) startup(ctx context.Context) {
	if err := a.ensureDefaults(ctx); err != nil {
		println("startup defaults:", err.Error())
	}
}

func (a *App) shutdown(ctx context.Context) {
	_ = a.store.Close()
}

func (a *App) ensureDefaults(ctx context.Context) error {
	list, err := a.accounts.List(ctx, true)
	if err != nil {
		return err
	}
	if len(list) == 0 {
		if _, err := a.accounts.Create(ctx, accounts.Input{
			Name: "নগদ", Type: string(accounts.Cash), SortOrder: 1,
		}); err != nil {
			return err
		}
	}

	defaults := map[string]string{
		"language":         "bn",
		"numerals":         "bn",
		"theme":            "light",
		"lock_timeout":     "15",
		"backup_enabled":   "true",
		"backup_keep":      "30",
		"sync_enabled":     "false",
		"enabled_services": `["finance"]`,
		"onboarding_done":  "false",
	}
	for k, v := range defaults {
		if _, ok, err := a.settings.Get(ctx, k); err != nil {
			return err
		} else if !ok {
			if err := a.settings.Set(ctx, k, v); err != nil {
				return err
			}
		}
	}
	return nil
}

// GetVersion returns the build version injected with -ldflags "-X main.version=...".
func (a *App) GetVersion() string {
	return version
}

func (a *App) GetAccounts(includeArchived bool) ([]accounts.Account, error) {
	return a.accounts.List(context.Background(), includeArchived)
}

func (a *App) GetAccountViews(includeArchived bool) ([]ledger.AccountView, error) {
	ctx := context.Background()
	list, err := a.accounts.List(ctx, includeArchived)
	if err != nil {
		return nil, err
	}
	balances, err := a.ledger.Balances(ctx, "")
	if err != nil {
		return nil, err
	}
	out := make([]ledger.AccountView, 0, len(list))
	for _, acc := range list {
		out = append(out, ledger.AccountView{
			ID:         acc.ID,
			Name:       acc.Name,
			Type:       acc.Type,
			Provider:   acc.Provider,
			Identifier: acc.Identifier,
			IsArchived: acc.IsArchived,
			Balance:    balances[acc.ID],
		})
	}
	return out, nil
}

func (a *App) CreateAccount(in accounts.Input) (accounts.Account, error) {
	return a.accounts.Create(context.Background(), in)
}

func (a *App) UpdateAccount(id string, in accounts.Input) (accounts.Account, error) {
	return a.accounts.Update(context.Background(), id, in)
}

func (a *App) SetAccountArchived(id string, archived bool) error {
	return a.accounts.SetArchived(context.Background(), id, archived)
}

func (a *App) GetCategories(kind string) ([]categories.Category, error) {
	return a.categories.List(context.Background(), kind)
}

func (a *App) CreateCategory(in categories.Input) (categories.Category, error) {
	return a.categories.Create(context.Background(), in)
}

func (a *App) ArchiveCategory(id string) error {
	return a.categories.SetArchived(context.Background(), id, true)
}

func (a *App) CreateTransaction(in ledger.Input) (ledger.Transaction, error) {
	return a.ledger.Create(context.Background(), in)
}

func (a *App) UpdateTransaction(id string, in ledger.Input) (ledger.Transaction, error) {
	return a.ledger.Update(context.Background(), id, in)
}

func (a *App) DeleteTransaction(id string) error {
	return a.ledger.Delete(context.Background(), id)
}

func (a *App) RestoreTransaction(id string) error {
	return a.ledger.Restore(context.Background(), id)
}

func (a *App) GetTransactions(f ledger.Filter) ([]ledger.Transaction, error) {
	return a.ledger.List(context.Background(), f)
}

func (a *App) GetDashboard() (ledger.Dashboard, error) {
	return a.ledger.Dashboard(context.Background())
}

func (a *App) GetMonthlySummary(year, month int) (ledger.Summary, error) {
	return a.ledger.MonthlySummary(context.Background(), year, time.Month(month))
}

func (a *App) GetSettings() (map[string]string, error) {
	out, err := a.settings.All(context.Background())
	if err != nil {
		return nil, err
	}
	return out, nil
}

func (a *App) SetSetting(key, value string) error {
	return a.settings.Set(context.Background(), key, value)
}

// GetEnabledServices returns the enabled service ids as stored in settings.
func (a *App) GetEnabledServices() ([]string, error) {
	raw, ok, err := a.settings.Get(context.Background(), "enabled_services")
	if err != nil {
		return nil, err
	}
	if !ok {
		return []string{"finance"}, nil
	}
	var ids []string
	if err := json.Unmarshal([]byte(raw), &ids); err != nil {
		return []string{"finance"}, nil
	}
	return ids, nil
}
