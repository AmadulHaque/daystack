package apperr

// Error is a user-facing error identified by a stable code. The frontend maps
// codes to localized messages.
type Error struct {
	Code    string
	Message string
}

func (e *Error) Error() string { return e.Message }

func New(code, message string) error { return &Error{Code: code, Message: message} }
