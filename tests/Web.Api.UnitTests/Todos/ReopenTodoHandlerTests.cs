using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Hybrid;
using Web.Api.Authentication;
using Web.Api.Common;
using Web.Api.Database;
using Web.Api.Features.Todos;
using Web.Api.UnitTests.Abstractions;

namespace Web.Api.UnitTests.Todos;

public sealed class ReopenTodoHandlerTests : BaseHandlerTest
{
    private static readonly Guid UserId = Guid.NewGuid();

    [Fact]
    public async Task Handle_Should_ReturnNotFound_WhenTodoDoesNotExist()
    {
        await using ApplicationDbContext context = CreateDbContext();
        HybridCache cache = CreateCache();
        IUserContext userContext = Substitute.For<IUserContext>();
        userContext.UserId.Returns(UserId);
        var handler = new ReopenTodo.Handler(context, userContext, cache);

        Result result = await handler.Handle(new ReopenTodo.Command(Guid.NewGuid()), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("TodoItems.NotFound");
    }

    [Fact]
    public async Task Handle_Should_ReturnAlreadyOpen_WhenTodoIsNotCompleted()
    {
        await using ApplicationDbContext context = CreateDbContext();
        Guid todoItemId = await SeedTodoAsync(context, isCompleted: false);
        HybridCache cache = CreateCache();
        IUserContext userContext = Substitute.For<IUserContext>();
        userContext.UserId.Returns(UserId);
        var handler = new ReopenTodo.Handler(context, userContext, cache);

        Result result = await handler.Handle(new ReopenTodo.Command(todoItemId), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("TodoItems.AlreadyOpen");
    }

    [Fact]
    public async Task Handle_Should_ReopenTodoAndDispatchDomainEvent_WhenCompleted()
    {
        IDomainEventsDispatcher dispatcher = Substitute.For<IDomainEventsDispatcher>();
        await using ApplicationDbContext context = CreateDbContext(dispatcher);
        Guid todoItemId = await SeedTodoAsync(context, isCompleted: true);
        HybridCache cache = CreateCache();
        IUserContext userContext = Substitute.For<IUserContext>();
        userContext.UserId.Returns(UserId);
        var handler = new ReopenTodo.Handler(context, userContext, cache);

        Result result = await handler.Handle(new ReopenTodo.Command(todoItemId), CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        TodoItem todoItem = await context.TodoItems.SingleAsync(t => t.Id == todoItemId);
        todoItem.IsCompleted.ShouldBeFalse();
        todoItem.CompletedAt.ShouldBeNull();
        await dispatcher.Received().DispatchAsync(
            Arg.Is<IEnumerable<IDomainEvent>>(events => events.Any(e => e is TodoItemReopenedDomainEvent)),
            Arg.Any<CancellationToken>());
    }

    private static async Task<Guid> SeedTodoAsync(ApplicationDbContext context, bool isCompleted)
    {
        var todoItem = new TodoItem
        {
            Id = Guid.NewGuid(),
            UserId = UserId,
            Description = "Existing todo",
            Priority = Priority.Low,
            Labels = [],
            IsCompleted = isCompleted,
            CreatedAt = DateTime.UtcNow,
            CompletedAt = isCompleted ? DateTime.UtcNow : null
        };

        context.TodoItems.Add(todoItem);
        await context.SaveChangesAsync();
        return todoItem.Id;
    }
}
