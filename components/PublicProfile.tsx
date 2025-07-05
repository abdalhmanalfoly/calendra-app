'use client'

import { getPublicEvent, PublicEvent } from "@/server/actions/createEvent"
import { useEffect, useState } from "react"
import Loading from "./Loading"
import { Copy, Eye } from "lucide-react"
import { useUser } from "@clerk/nextjs"
import { Button } from "./ui/button"
import { toast } from "sonner"
import PublicEventCard from "./PublicEventCard"

type PublicProfileProps = {
    userId: string // The user ID for the profile
    fullName: string | null // User's full name
  }


  export default function PublicProfile({ userId, fullName }: PublicProfileProps)
{

    const {user} =useUser()

    // state to store events and loading state 

    const [events , setEvents] = useState<PublicEvent[]|null>(null) ///... init to null


    const copyProfileUrl =async ()=>{
        try{
            await navigator.clipboard.writeText(`${window.location.origin}/book/${userId}`)
            toast("profile URL copied to clipoard !")
        } catch(error){
            console.error("failed to copy URL : ", error)
        }
    }

    useEffect(()=>{
        const fetchEvents  = async ()=>{
            try{
                const fetchEvents = await getPublicEvent(userId)
                // call the action to get public event

                setEvents(fetchEvents)
            } catch(error){
                console.error("Error fetching events : " , error)
                setEvents([])
            }
        }
        fetchEvents()
    },[userId])
    // getPublicEvent();


    // if not events

    if(events === null ){
        return (
            <div className="max-w-5xl mx-auto text-center">
                <Loading/>
            </div>
        )
    }

    

    return (
        <div className="max-w-5xl mx-auto p-5">


            {user?.id === userId && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-7 mt-0 font-bold">
                    <Eye className="w-4 h-4" />
                    <p>this is how people will see your public profile </p>
                </div>
            )}

            <div className="text-3xl flex justify-center mb-7 md:text-5xl font-bold ">
                {fullName}
            </div>

            {/* copy public profile url button */}

            {user?.id === userId && (
                <div className="flex justify-center mb-6">

                    <Button 

                        className="cursor-pointer"
                        variant={"outline"}
                        onClick={copyProfileUrl}
                    >
                        <Copy className="size-4" />
                            Copy Public Profile URL
                    </Button>

                </div>
            )}

                {/* welcome  msg */}
                <div className="text-muted-foreground mb-6 max-w-sm mx-auto text-center">
                    <p className="font-bold text-2xl"> 
                        Time to meet 👨‍💼👨‍💼
                    </p>
                    <br className="flex" /> Pick an event and lets make it official by booking.
                </div>


                {events.length === 0 ? (
                <div className="text-center text-muted-foreground">
                No events available at the moment.
                </div>
            ) : (
                <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
                {events.map((event) => (
                    // Render a card for each event
                    <PublicEventCard key={event.id} {...event} />
                ))}
                </div>
            )}


        </div>


    )

}
