'use server'

import { db } from "@/drizzle/db"
import { daysOfWeek, scheduleAvailabilityTable, schedulesTable } from "@/drizzle/schema"
import { scheduleFormSchema } from "@/schema/schedule"
import { auth } from "@clerk/nextjs/server"
import { eq } from "drizzle-orm"
import { BatchItem } from "drizzle-orm/batch"
import { revalidatePath } from "next/cache"
import z from "zod"
import { getCalendarEventTimes } from "../google/googelCalendar"
import { addMinutes, areIntervalsOverlapping, isFriday, isMonday, isSaturday, isSunday, isThursday, isTuesday, isWednesday, isWithinInterval, setHours, setMinutes } from "date-fns"
import {fromZonedTime} from 'date-fns-tz'


type ScheduleRow = typeof schedulesTable.$inferSelect

type AvalibilitiesRow = typeof scheduleAvailabilityTable.$inferSelect

export type FullSchedule = ScheduleRow & {
    avalibilities:AvalibilitiesRow[]
}

export async function getSchedule(
    userId: string
): Promise<FullSchedule> {

    const schedule= await db.query.schedulesTable.findFirst({
        where:({clerkUserId},{eq})=> eq(clerkUserId,userId),
        with:{
            avalibilities:true,
        },
    })
    return schedule as FullSchedule 

}


// This server action saves the user's schedule and availabilities
export async function saveSchedule(
  unsafeData: z.infer<typeof scheduleFormSchema> 
) {
  try {
    const { userId } = await auth() 

    const { success, data } = scheduleFormSchema.safeParse(unsafeData)

    // If validation fails or no user is authenticated, throw an error
    if (!success || !userId) {
      throw new Error("Invalid schedule data or user not authenticated.")
    }

    // Destructure availabilities and the rest of the schedule data
    const { availabilities, ...scheduleData } = data

    // Insert or update the user's schedule and return the schedule ID
    const [{ id: scheduleId }] = await db
      .insert(schedulesTable)
      .values({ ...scheduleData, clerkUserId: userId }) // Associate schedule with the current user
      .onConflictDoUpdate({
        target: schedulesTable.clerkUserId, // Update if a schedule for this user already exists
        set: scheduleData,
      })
      .returning({ id: schedulesTable.id }) // Return the schedule ID for use in the next step

    // Initialize SQL statements for batch execution
    const statements: [BatchItem<"pg">] = [
      // First, delete any existing availabilities for this schedule
      db
        .delete(scheduleAvailabilityTable)
        .where(eq(scheduleAvailabilityTable.scheduleId, scheduleId)),
    ]

    // If there are availabilities, prepare an insert operation for them
    if (availabilities.length > 0) {
      statements.push(
        db.insert(scheduleAvailabilityTable).values(
          availabilities.map(availability => ({
            ...availability,
            scheduleId, // Link availability to the saved schedule
          }))
        )
      )
    }

    // Run all statements in a single transaction
    await db.batch(statements)

  } catch (error: any) {
    // Catch and throw an error with a readable message
    throw new Error(`Failed to save schedule: ${error.message || error}`)
  } finally {
    // Revalidate the /schedule path to update the cache and reflect the new data
    revalidatePath('/schedule')
  }
}







export async function getValidTimesFromSchedule(
    timesInOrder: Date[], // All possible time slots to check
    event: { clerkUserId: string; durationInMinutes: number } // Event-specific data
) : Promise<Date[]> {

  const {clerkUserId: userId, durationInMinutes} = event

  // Define the start and end of the overall range to check
  const start = timesInOrder[0]
  const end = timesInOrder.at(-1)

   // If start or end is missing, there are no times to check
   if (!start || !end) return []

   // Fetch the user's saved schedule along with their availabilities
  const schedule = await getSchedule(userId)

   // If no schedule is found, return an empty list (user has no availabilities)
   if (schedule == null) return []

  // Group availabilities by day of the week (e.g., Monday, Tuesday)
const groupedAvailabilities = schedule.avalibilities.reduce((acc, a) => {
  const key = a.dayOfWeek;
  if (!acc[key]) acc[key] = [];
  acc[key].push(a);
  return acc;
}, {} as Record<string, typeof schedule.avalibilities>)


   // Fetch all existing Google Calendar events between start and end
   const eventTimes = await getCalendarEventTimes(userId, {
    start,
    end,
  })

  // Filter and return only valid time slots based on availability and conflicts
  return timesInOrder.filter(intervalDate => {
    const availabilities = getAvailabilities(
      groupedAvailabilities,
      intervalDate,
      schedule.timezone
    )


  // Define the time range for a potential event starting at this interval
  const eventInterval = {
    start: intervalDate, // Proposed start time
    end: addMinutes(intervalDate, durationInMinutes), // Proposed end time (start + duration)
  }

  // Keep only the time slots that satisfy two conditions:
    return (
    // 1. This time slot does not overlap with any existing calendar events
    eventTimes.every(eventTime => {
      return !areIntervalsOverlapping(eventTime, eventInterval)
    }) &&
    // 2. The entire proposed event fits within at least one availability window
    availabilities.some(availability => {
      return (
        isWithinInterval(eventInterval.start, availability) && // Start is inside availability
        isWithinInterval(eventInterval.end, availability) // End is inside availability
      )
    })
  )



  })

}



function getAvailabilities(
  groupedAvailabilities: Partial<
    Record<
      (typeof daysOfWeek)[number],
      (typeof scheduleAvailabilityTable.$inferSelect)[]
    >
  >,
  date: Date,
  timezone: string
): { start: Date; end: Date }[] {
  // Determine the day of the week based on the given date
const dayOfWeek = (() => {
  if (isMonday(date)) return "Monday"
  if (isTuesday(date)) return "Tuesday"
  if (isWednesday(date)) return "Wednesday"
  if (isThursday(date)) return "Thursday"
  if (isFriday(date)) return "Friday"
  if (isSaturday(date)) return "Saturday"
  if (isSunday(date)) return "Sunday"
  return null
})()


  // If day of the week is not determined, return an empty array
  if (!dayOfWeek) return []

  // Get the availabilities for the determined day
  const dayAvailabilities = groupedAvailabilities[dayOfWeek]

  // If there are no availabilities for that day, return an empty array
  if (!dayAvailabilities) return []

  // Map each availability time range to a { start: Date, end: Date } object adjusted to the user's timezone
  return dayAvailabilities.map(({ startTime, endTime }) => {
    // Parse startTime (e.g., "09:30") into hours and minutes
    const [startHour, startMinute] = startTime.split(":").map(Number)
    // Parse endTime (e.g., "17:00") into hours and minutes
    const [endHour, endMinute] = endTime.split(":").map(Number)

    // Create a start Date object set to the correct hour and minute, then convert it to the given timezone
    const start = fromZonedTime(
      setMinutes(setHours(date, startHour), startMinute),
      timezone
    )

    // Create an end Date object set to the correct hour and minute, then convert it to the given timezone
    const end = fromZonedTime(
      setMinutes(setHours(date, endHour), endMinute),
      timezone
    )

    // Return the availability interval
    return { start, end }
  })
}

              
