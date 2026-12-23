import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/faqs')({
   component: FAQ,
  head: () => ({
    meta: [
      { title: 'Frequently asked questions | Dominic Bloomfield' },
      {
        name: 'description',
        content:
          'Questions people have asked me over the years put together so that you can better understand how to collect art.',
      },
    ],
  }),
})



type Section = { heading: string; body: string[] }


const sections: Section[] = [
  {
    heading: 'What is the difference between an art print and a fine art print?',
    body: [
      'An art print is typically described as an image or a digital scan of a work of art printed onto cardstock or poster paper. A fine art print is an image or a digital scan of a work of art printed onto heavyweight archival quality paper using museum-grade inks meant to last up to 100 years. ',
    ],
  },
  {
    heading: 'What does it mean to stretch a canvas?',
    body: [
      "Typically canvases come rolled by the yard and arent primed for painting. Streching involves pulling the canvas over a set of wooden bars, called stretcher bars, until the canvas is as tight as a drum, and stapling it down. This is usually how canvases come at major craft stores and how they are shown in exhibitions, but it's often cheaper for artists to buy a roll of raw canvas and stretch it themselves."
    ],
  },
  {
    heading: 'What does it mean to varnish a painting?',
    body: [
      'Varnish is a sealing agent designed to protect the artwork and increase the vibrancy and contrast of its colors. Varish is typically either glossy, or matte, and is only applied to stretched canvases.',
    ],
  },
  {
    heading: 'Can you recommend me some art handling services if I want to frame, stretch, or varish one of your paintings?',
    body: [
      "Yes! Shoot me an email or text and I'd be more than happy to help you try to find some reputable services within your area. You can also request these services before or after your purchase, which is typically cheaper."
    ],
  },
  {
    heading: 'Do art prints come signed and framed?',
    body: [
      "No, unless otherwise stated, I do not sign or preemtively frame prints."
    ],
  },

   {
    heading: 'Do you do commissions?',
    body: [
      "Yes, I do custom paintings, just send an email to art@dominicbloomfield.com with the size you'd like and whatever references and themes you want me to work with and I'll send you over a quote."
    ],
  },

  
]

function FAQ() {
  return (
    <main className="rise-in mx-auto w-full max-w-7xl px-5 pb-20 pt-28 lg:px-12 lg:pb-32 lg:pt-36">
      <h1 className="bg-[#FAD305] lg:w-1/3 w-1/2 text-5xl font-black tracking-tight lg:text-8xl">
        FAQS
      </h1>

      <p className="mt-10 max-w-2xl text-xl font-light leading-relaxed lg:mt-16 lg:text-2xl">
        I put together some questions people have asked me over the years to better help you understand some of the language and practices for collecting art!
      </p>

      <div className="mt-16 lg:mt-24">
        {sections.map((section) => (
          <section
            key={section.heading}
            className="grid gap-4 border-t border-black/40  py-8 lg:grid-rows-[3rem_1fr]  lg:gap-12 lg:py-12"
          >
            <h2 className="text-2xl font-bold tracking-tight  lg:top-28 lg:self-start">
              {section.heading}
            </h2>
            <div className="flex text-xl max-w-prose flex-col gap-4 font-light leading-relaxed">
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
        <div><p className='text-xl border-t border-black/40 pt-12 '>Dont see your question? <Link className='underline' to = "/contact">Send me a message!</Link></p></div>
      </div>
    </main>
  )
}
