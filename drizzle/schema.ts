import { relations } from 'drizzle-orm';
import { boolean,pgEnum, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';


const createAT = timestamp('createAt').notNull().defaultNow();

const updateAT = timestamp('updateAt').notNull().defaultNow().$onUpdate(()=> new Date());

export const daysOfWeek = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const scheduleDayOfWeekEnum = pgEnum("day_of_week", daysOfWeek);


export const eventTable = pgTable('events', {

    // The `id` field is a unique identifier for each user.
  id: uuid('id').primaryKey().defaultRandom(),

  // The `name` field is used to store the user's name.


  name: text('name').notNull(),


  // description: text('description').notNull().default(''),

    description: text('description'),


    durationInMinutes: integer('duration_in_minutes').notNull(),

clerkUserId: text('clerkUsserId').notNull(),

    isActive: boolean('is_active').default(true).notNull(),
    createAT,
    updateAT,



},
    table =>([
        index("clerckuseridindex").on(table.clerkUserId),

    ])
);

// schedules table

export const schedulesTable = pgTable('schedules',{
    id:uuid("id").primaryKey().defaultRandom(),
    timezone:text("timezone").notNull(),
    clerkUserId:text("clerkUserId").notNull().unique(),
    createAT,
    updateAT,
});

export const scheduleRelations = relations(schedulesTable,({many})=>({
    avalibilities:many(scheduleAvailabilityTable)
}))

export const scheduleAvailabilityTable = pgTable("schedule_availability", {
  id: uuid("id").primaryKey().defaultRandom(),
  scheduleId: uuid("schedule_id").notNull().references(() => schedulesTable.id, { onDelete: "cascade" }),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  dayOfWeek: scheduleDayOfWeekEnum("day_of_week").notNull(),
}, (table) => ({
  scheduleIdIndex: index("schedule_id_index").on(table.scheduleId),
    })

)

export const scheduleAvailabilityRelatios = relations(scheduleAvailabilityTable,({one})=>({
    schedule:one(schedulesTable,{
        fields:[scheduleAvailabilityTable.scheduleId],
        references:[schedulesTable.id]
    })
}))