// Package customers is the server of the Customers resource. It renders the
// same page (`customers/index`) with the same prop keys and types that
// `mockup/data/customers.ts` delivered. Check with `specsfy backend contract`
// before writing it and with `specsfy compare` after.
package customers

import (
	"strings"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

// Filters are the query string of the list. r.Query drops invalid values
// and keeps the zero value, so a stale `?status=deleted` lists everyone.
type Filters struct {
	Search string `json:"search"`
	Status string `json:"status"`
}

func (f *Filters) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Search, rule.Max(100)),
		rule.Field(&f.Status, rule.In("active", "inactive")),
	)
}

// CustomerForm is the body of POST /customers, the fields of the mockup form.
type CustomerForm struct {
	Name    string `json:"name"`
	Email   string `json:"email"`
	Company string `json:"company"`
	Status  string `json:"status"`
}

func (f *CustomerForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.Customer]()),
		rule.Field(&f.Company, rule.Required, rule.Max(255)),
		rule.Field(&f.Status, rule.Required, rule.In("active", "inactive")),
	)
}

// Index lists customers with the search and status filters of the mockup.
func Index(r *web.Request) *web.Response {
	filters, err := r.Query[Filters]()
	if err != nil {
		return web.Fail(err)
	}
	search := strings.TrimSpace(filters.Search)

	query := model.Query[models.Customer]()
	if search != "" {
		pattern := "%" + search + "%"
		query = query.WhereGroup(func(q *model.Builder[models.Customer]) *model.Builder[models.Customer] {
			return q.WhereLike("name", pattern, false).
				OrWhereLike("email", pattern, false).
				OrWhereLike("company", pattern, false)
		})
	}
	if filters.Status != "" {
		query = query.WhereEq("status", filters.Status)
	}
	customers, err := query.OrderBy("name").OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	if customers == nil {
		// An empty list must reach the page as [], not null: the mockup
		// contract types it as an array.
		customers = []models.Customer{}
	}

	status := filters.Status
	if status == "" {
		status = "all"
	}

	return inertia.Render("customers/index", inertia.Props{
		"customers": customers,
		"filters":   map[string]string{"search": search, "status": status},
		"error":     nil,
	})
}

// Store creates the customer and redirects with the flash the mockup declared.
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[CustomerForm]()
	if err != nil {
		return web.Fail(err)
	}

	customer := models.Customer{
		Name:    form.Name,
		Email:   form.Email,
		Company: form.Company,
		Status:  models.CustomerStatus(form.Status),
	}
	if err := model.Create(r, &customer); err != nil {
		return web.Fail(err)
	}

	// Session flash, read by the share function of bootstrap/app.go into
	// props.flash, where the mockup (mockup/shared.ts) puts it. inertia.Flash
	// would send it to the page.flash field instead, which the mockup does
	// not read.
	r.Session().Flash("success", "Customer created.")

	return web.RedirectRoute("customers.index")
}
