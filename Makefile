WAILS ?= wails

.PHONY: dev build test lint fmt

dev:
	$(WAILS) dev

build:
	$(WAILS) build

test:
	go test ./...
	cd frontend && npm test

lint:
	gofmt -l .
	go vet ./...
	cd frontend && npm run typecheck

fmt:
	gofmt -w .
