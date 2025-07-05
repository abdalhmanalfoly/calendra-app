import { ScheduleForm } from '@/components/forms/ScheduleForm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getSchedule } from '@/server/actions/schedule';
import { auth } from '@clerk/nextjs/server'
import React from 'react'

async function page() {

    const {userId,redirectToSignIn} =await auth()

    if(!userId) return redirectToSignIn();

    
    const schedule = await getSchedule(userId)

  return (
    <div>
        <Card className='max-w-md mx-auto border-8 border-blue-200 shadow-2xl shadow-accent-foreground' >
            <CardHeader>
                <CardTitle>
                    Schedule
                </CardTitle>
            </CardHeader>
            <CardContent>
<ScheduleForm
  schedule={
    schedule
      ? {
          timezone: schedule.timezone,
          availabilities: schedule.avalibilities,
        }
      : {
          timezone: 'Africa/Cairo (GMT+3)', 
          availabilities: [],
        }
  }
/>

            </CardContent>
        </Card>
    </div>
  )
}

export default page
