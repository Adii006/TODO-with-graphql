import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CreateTodoInput } from './dto/create-todo.input';
import { UpdateTodoInput } from './dto/update-todo.input';
import { Todo, TodoStats } from './models/todo.model';
import { TodoService } from './todo.service';

@Resolver(() => Todo)
export class TodoResolver {
  constructor(private readonly todoService: TodoService) {}

  @Query(() => [Todo], { name: 'todos' })
  findAll() {
    return this.todoService.findAll();
  }

  @Query(() => Todo, { name: 'todo' })
  findOne(@Args('id', { type: () => ID }) id: string) {
    return this.todoService.findOne(id);
  }

  @Query(() => TodoStats, { name: 'todoStats' })
  stats() {
    return this.todoService.stats();
  }

  @Mutation(() => Todo)
  createTodo(@Args('input') input: CreateTodoInput) {
    return this.todoService.create(input);
  }

  @Mutation(() => Todo)
  updateTodo(@Args('input') input: UpdateTodoInput) {
    return this.todoService.update(input);
  }

  @Mutation(() => Todo)
  toggleTodo(@Args('id', { type: () => ID }) id: string) {
    return this.todoService.toggle(id);
  }

  @Mutation(() => Todo)
  removeTodo(@Args('id', { type: () => ID }) id: string) {
    return this.todoService.remove(id);
  }
}

