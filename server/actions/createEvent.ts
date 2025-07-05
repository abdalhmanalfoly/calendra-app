'use server'
import {z} from 'zod'
import { eventFormSchema } from '@/schema/events'
import { auth } from '@clerk/nextjs/server'
import { db } from '@/drizzle/db'
import { eventTable } from '@/drizzle/schema'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { and, eq } from 'drizzle-orm'
import { asyncWrapProviders } from 'async_hooks'

export async function createEvent(unsafeData:z.infer<typeof eventFormSchema>): Promise<{error :boolean }| undefined>{

        const {userId} = await auth()
        const {success,data} = eventFormSchema.safeParse(unsafeData)
        if(!success || !userId){
            return{error : true}
        }
        // event data in db tables

        await db.insert(eventTable).values({
            ...data,
            clerkUserId: userId });
        revalidatePath('/events')
        redirect('/events')


}

export async function updateEvent(id:string,unsafeData:z.infer<typeof eventFormSchema>):Promise<void>{
 try{

        const {userId} = await auth()
        const {success,data} = eventFormSchema.safeParse(unsafeData)
        if(!success || !userId){
            throw new Error("Invalid event data or user not authenticated.")
        }
        // event data in db tables

        const {rowCount} = await db.update(eventTable).set({...data}).where(and(eq(eventTable.id,id),eq(eventTable.clerkUserId,userId)))

        if(rowCount === 0){
            throw new Error("event not found or user not authorized to update this event .")

        }
        
    }catch(error : any){
        throw new Error(`faild to update event : ${error.message || error}`)
    } finally {
        revalidatePath('/events')

        redirect('/events')
    }
}

export async function deleteEvent(id: string): Promise<void> {
  try {
    const { userId } = await auth();

    if (!userId) {
      throw new Error("user not authenticated (login in).");
    }

    const { rowCount } = await db
      .delete(eventTable)
      .where(
        and(eq(eventTable.id, id), eq(eventTable.clerkUserId, userId))
      );

    if (rowCount === 0) {
      throw new Error("event not found or user not authorized to delete this event.");
    }

  } catch (error: any) {
    throw new Error(`failed to delete event: ${error.message || error}`);
  } finally {
    revalidatePath('/events');
    redirect('/events');
  }
}


type EventRow = typeof eventTable.$inferSelect

// normal events

export async function getEvents(clerkUserId:string):Promise<EventRow[]> {
    const events = await db.query.eventTable.findMany({
        where: ({clerkUserId:userIdCol},{eq})=>eq(userIdCol,clerkUserId),
        orderBy:({name},{asc,sql})=> asc(sql`lower(${name})`),

    })
    return events
}
export async function getEvent(userId:string,eventId:string):Promise<EventRow|undefined>{
    const event = await db.query.eventTable.findFirst({
        where:({id,clerkUserId},{and,eq})=>and(eq(clerkUserId,userId),eq(id,eventId)),

    })
    return event ?? undefined 
}

// puplic events

export type PublicEvent = Omit<EventRow,"isActive"> & {isActive:true} // make type to public events

export async function getPublicEvent(clerkUserId :string): Promise<PublicEvent[]>{
  const events = await db.query.eventTable.findMany({
    where: ({clerkUserId:userIdCol,isActive},{eq,and})=>
      and(eq(userIdCol,clerkUserId),eq(isActive,true)),
    orderBy:({name},{asc,sql})=>asc(sql`lower(${name})`),
  })
  return events as PublicEvent[]
}