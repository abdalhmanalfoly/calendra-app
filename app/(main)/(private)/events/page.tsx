import React from 'react'
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { CalendarPlus, CalendarRange } from "lucide-react";
import { auth } from '@clerk/nextjs/server';
import { getEvents } from '@/server/actions/createEvent';
import EventCard from '@/components/Cards/EventCard';

async function page() {
  const {userId,redirectToSignIn} = await auth();
  if(!userId) return redirectToSignIn()

    const events = await getEvents(userId);

  return (
    <div>
      <section className='flex flex-col items-center gap-16 animate-fade-in'>
      {/* page title and button to create event */}
        <div className="flex gap-4 items-baseline">
                        <h1 className="text-4xl xl:text-5xl font-black mb-6">
                            Events
                        </h1>
                        
                        <Button 
                        className="bg-blue-500 hover:bg-blue-400 text-white py-6 hover:scale-110 duration-500 border-b-4 border-blue-700 hover:border-blue-500 rounded-2xl shadow-accent-foreground text-2xl font-black"
                        asChild>
                            <Link href="/events/new">
                            <CalendarPlus className="mr-4 size-7" /> Create Event
                            </Link>
                        </Button>
                </div>

                {events.length > 0 ? (
                  <div className='grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4 p-10'>
                    {events.map(event=>(
                      <EventCard key={event.id} {...event} />
                    ))}
                  </div>
                ):(
                  <div className='flex flex-col items-center gap-4'>
                    <CalendarRange className='size-20  mx-auto text-black'/>
                    <p className='m-1 p-2 text-2xl flex justify-center items-center text-zinc-500'>you do not have any events yet . Create your first event to get started</p> 
                    <Button 
                        className="bg-blue-500 hover:bg-blue-400 text-white py-6 hover:scale-110 duration-500 border-b-4 border-blue-700 hover:border-blue-500 rounded-2xl shadow-accent-foreground text-2xl font-black"
                        asChild>
                          <Link href='/events/new' >
                          <CalendarPlus className='mr-4 size-7 '/> new event
                          </Link>
                        </Button>
                  </div>
                )}

      </section>
    </div>
  )
}

export default page
