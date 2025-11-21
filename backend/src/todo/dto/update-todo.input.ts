import { Field, ID, InputType } from '@nestjs/graphql';
import { IsBoolean, IsOptional, MaxLength, MinLength } from 'class-validator';

@InputType()
export class UpdateTodoInput {
  @Field(() => ID)
  id!: string;

  @Field({ nullable: true })
  @IsOptional()
  @MinLength(1)
  @MaxLength(120)
  title?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  completed?: boolean;
}

