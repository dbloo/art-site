import {isOnSale, SALE} from "./sale";
import {Link} from "@tanstack/react-router"
import {products} from "#/siteinfo/products"
import React, {useEffect, useState, useRef} from "react";
import { BellDot } from "lucide-react";

type Item = {
    id: number;
    name: string;
    slug: string;
    medium: string;
    size: string;
    images: string[];
    description: string;
    year: string;
    thumbnail: string;
    isSeries: boolean;
    series?: string;
    limitedEdition?: boolean;
    forSale?: boolean;
    price?: number;
    from?: string;
    to?: string;
    prints?: {
        price: number;
    }[];

  
}

interface DateRangeProps {
  from: Date;
  to: Date;
  className?: string;
  children?: React.ReactNode;
}



export const Timer = ({from, to, className, children}: DateRangeProps) => {
     const now = Date.now();
    const end = useRef(new Date(to).getTime());
    const start = useRef(new Date(from).getTime());

    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const [timer, setTimer] = useState({timeLeft: Math.max(0, end.current - now), timeStart: Math.max(0, start.current - now)})


function formatTime () {
    const days = Math.floor(timer.timeStart / (1000 * 60 * 60 * 24));
        const hours   = Math.floor((timer.timeStart % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((timer.timeStart % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timer.timeStart % (1000 * 60)) / 1000);

        const pad = (n: number) => String(n).padStart(2, "0");

      
             if (days > 1) {
                return `Available in ${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;}
        
            if (days === 1) {
        return `Available in ${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s `;
      }
  
      if (hours > 1) {
        return `Available in ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
      }
  
      if (hours === 1) {
        return `Available in ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s `;
      }
  
      if (minutes > 1) {
        return `Available in ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s `;
      }
  
      if (minutes === 1) {
        return `Available in ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s `;
      }

      if (seconds > 1) { 

        return `Available in ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s `;

      }
  
      if (seconds === 1) {
        return `Opening...`;
      }


      
     
      
        if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s `;
        return `${pad(Math.floor((timer.timeLeft % (1000 * 60 * 60 * 24 * 168)) / (1000 * 60 * 60 * 24)))}d ${pad(Math.floor((timer.timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)))}h ${pad(Math.floor((timer.timeLeft % (1000 * 60 * 60)) / (1000 * 60)))}m ${pad(Math.floor((timer.timeLeft % (1000 * 60)) / 1000))}s`;
}
   useEffect(() => {
        
        
    
    intervalRef.current = setInterval(() => {
        const now = new Date().getTime();
        const remainingStart = start.current - now;
        const remainingEnd = end.current - now;

        if (remainingEnd <= 0 ) {

            setTimer(timer => ({...timer, timeLeft: 0, timeStart: 0}));
            clearInterval(intervalRef.current!);
        } else if (remainingStart <= 0 ) {

            setTimer(timer => ({...timer, timeLeft: Math.max(0, remainingEnd), timeStart: 0}));


        } else {

            setTimer(timer => ({...timer, timeLeft: Math.max(0, remainingEnd), timeStart: Math.max(0, remainingStart)}));
        }



    }, 1000);


    return () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);

        }
    };
}, []); 



    

    return (
        <div className={`${className}`}>
            <span className={`${className} bg-[#FAD305] backdrop-blur-2xl  border flex gap-3  tabular-nums border-[#FAD305]/80  font-medium  tracking-wide justify-center items-center pl-2 pr-5 pt-0 pb-0 ${timer.timeLeft < 31000 && timer.timeLeft != 0 ? "animate-pulse" : ""}`}>
                {children} {(formatTime())} 
            </span>
        </div>
    );
}

interface TimedReleaseProps {
  from: Date;
  to: Date;
  className?: string;
  item:string;
  children?: React.ReactNode
}

export const TimedRelease = ({className, children, item, from, to}: TimedReleaseProps) => {
    const currentDate = new Date();
    const fromDate = new Date(from);
    const toDate = new Date(to);

    const print = products.prints.find((p) => p.name === item);



    return (
        <div className='pb-10 relative '>
            
                       {fromDate.getTime() > currentDate.getTime() && <div className = "absolute w-full flex justify-end p-5"> <Link to = "#newsletter"><div className = "shadow-lg items-center border border-black bg-white  rounded-full pr-3 flex flex-row gap-2 text-sm "><span className="bg-[#FAD305] shadow-lg border-2 cursor-pointer hover:-translate-y-0.5 ease-in-out transition-all hover:brightness-110 border-black flex  size-8 items-center justify-center rounded-full "><BellDot size = {18} className = ""/></span><p className = "">Notify me</p></div></Link></div> }

            
                                    <Link className="block" to={`/print/${print?.slug}`}>
                        <div className="group relative isolate z-0 hover:z-10 w-full h-120 hover:-translate-y-1 transition-transform ease-in-out">
                            <div className="spin-glow absolute inset-0 -z-10" />

                            <div
                            style={{ backgroundImage: `url(${print?.thumbnail})` }}
                            className="absolute inset-0 bg-cover bg-center rounded-2xl shadow-lg group-hover:brightness-70 transition-all ease-in-out"
                            />

                            <div className="absolute inset-0 z-10">
                            {(from.getTime() > currentDate.getTime()) && from.getDate() >= currentDate.getDate() && <Timer children={children} className={className} from={fromDate} to={toDate} />}
                            </div>
                        </div>

                        <h1 className="text-3xl lg:text-left text-center mt-5 font-bold mb-5">{print?.name}</h1>
                        {(from.getTime() > currentDate.getTime()) && from.getDate() >= currentDate.getDate() ? (<p className = "text-black/70 lg:text-left text-center">Available on {from.toDateString()}</p>):(<p className = "text-black/70 lg:text-left text-center">Available until {to.toDateString()}</p>)}

                        <div className="flex flex-row justify-between w-full">
                            {from < currentDate && (
                            <div className="flex flex-row items-center text-center gap-3 mr-10 justify-center">
                                From{" "}
                                {isOnSale && (
                                <p className="lg:text-xl text-lg line-through decoration-2 opacity-30 font-light mt-10 mb-10 text-center">
                                    ${print?.price}
                                </p>
                                )}
                                <p className={`lg:text-2xl text-xl ${isOnSale ? "bg-[#FAD305]" : ""} lg:font-medium mt-10 mb-10 text-center`}>
                                $
                                {(isOnSale
                                    ? print?.prints[0].price - (print?.prints[0].price * SALE.percentOff) / 100
                                    : print?.prints[0].price
                                ).toLocaleString()}
                                </p>
                            </div>
    )}
  </div>
</Link>
                  </div>
    )
}

export const LimitedRelease = ({item, from, to}: {item: Item, from: string, to: string}) => {
    return (
        <div className = "flex flex-col gap-2">
            <h1 className = "text-2xl font-black">Limited Release</h1>
            <p className = "text-lg font-light opacity-60">This product is only available for purchase between {from} and {to}</p>
        </div>
    )
}