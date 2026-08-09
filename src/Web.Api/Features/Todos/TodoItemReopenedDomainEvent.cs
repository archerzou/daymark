using Web.Api.Common;

namespace Web.Api.Features.Todos;

public sealed record TodoItemReopenedDomainEvent(Guid TodoItemId) : IDomainEvent;
