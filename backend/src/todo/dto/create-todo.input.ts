import { Field, InputType } from '@nestjs/graphql';
import { MaxLength, MinLength } from 'class-validator';

@InputType()
export class CreateTodoInput {
  @Field()
  @MinLength(1)
  @MaxLength(120)
  title!: string;
}

