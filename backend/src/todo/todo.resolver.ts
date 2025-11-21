import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CreateTodoInput } from './dto/create-todo.input';
import { UpdateTodoInput } from './dto/update-todo.input';
import { Todo, TodoStats } from './models/todo.model';
import { TodoService } from './todo.service';
import { GqlAuthGuard } from '../auth/guards/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/types/auth-user.type';

@Resolver(() => Todo)
export class TodoResolver {
  constructor(private readonly todoService: TodoService) {}

  @Query(() => [Todo], { name: 'todos' })
  @UseGuards(GqlAuthGuard)
  findAll(@CurrentUser() user: AuthUser) {
    return this.todoService.findAll(user.id);
  }

  @Query(() => Todo, { name: 'todo' })
  @UseGuards(GqlAuthGuard)
  findOne(@Args('id', { type: () => ID }) id: string, @CurrentUser() user: AuthUser) {
    return this.todoService.findOne(id, user.id);
  }

  @Query(() => TodoStats, { name: 'todoStats' })
  @UseGuards(GqlAuthGuard)
  stats(@CurrentUser() user: AuthUser) {
    return this.todoService.stats(user.id);
  }

  @Mutation(() => Todo)
  @UseGuards(GqlAuthGuard)
  createTodo(@Args('input') input: CreateTodoInput, @CurrentUser() user: AuthUser) {
    return this.todoService.create(input, user.id);
  }

  @Mutation(() => Todo)
  @UseGuards(GqlAuthGuard)
  updateTodo(@Args('input') input: UpdateTodoInput, @CurrentUser() user: AuthUser) {
    return this.todoService.update(input, user.id);
  }

  @Mutation(() => Todo)
  @UseGuards(GqlAuthGuard)
  toggleTodo(@Args('id', { type: () => ID }) id: string, @CurrentUser() user: AuthUser) {
    return this.todoService.toggle(id, user.id);
  }

  @Mutation(() => Todo)
  @UseGuards(GqlAuthGuard)
  removeTodo(@Args('id', { type: () => ID }) id: string, @CurrentUser() user: AuthUser) {
    return this.todoService.remove(id, user.id);
  }
}

