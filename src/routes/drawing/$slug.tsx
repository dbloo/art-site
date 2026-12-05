import { createFileRoute } from '@tanstack/react-router'
import {ItemInfo} from '../../components/ui/productinfo'
import {drawings} from '@/siteinfo/drawings'

export const Route = createFileRoute('/drawing/$slug')({
  component: RouteComponent,
})

function RouteComponent() {
    const {slug} = Route.useParams();

  return <ItemInfo list = {drawings} slug = {slug}></ItemInfo> 
}
