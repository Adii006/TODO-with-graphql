import { Field, GraphQLISODateTime, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class Todo {
  @Field(() => ID)
  id!: string;

  @Field()
  title!: string;

  @Field()
  completed!: boolean;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;

  @Field(() => GraphQLISODateTime)
  updatedAt!: Date;

  @Field({ nullable: true })
  userId?: string;
}

@ObjectType()
export class TodoStats {
  @Field()
  total!: number;

  @Field()
  completed!: number;

  @Field()
  active!: number;
}

