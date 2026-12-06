package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

// Customer builds customers for the tests, like the Faker module of the mockup.
var Customer = factory.New(func(fake *factory.Faker) models.Customer {
	return models.Customer{
		Name:    fake.Name(),
		Email:   fake.Unique().Email(),
		Company: fake.Company(),
		Status:  models.CustomerActive,
	}
})
