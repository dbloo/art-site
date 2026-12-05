import { createFileRoute } from '@tanstack/react-router'
import {ItemInfo} from '../../components/ui/productinfo'
import {flyers} from '@/siteinfo/flyers'

export const Route = createFileRoute('/flyer/$slug')({
  component: RouteComponent,
})

function RouteComponent() {
    const {slug} = Route.useParams();

  return <ItemInfo list = {flyers} slug = {slug}></ItemInfo> 
}
