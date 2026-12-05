import { createFileRoute } from '@tanstack/react-router'
import {ItemInfo} from '../../components/ui/productinfo'
import {coverart} from '@/siteinfo/coverart'

export const Route = createFileRoute('/cover/$slug')({
  component: RouteComponent,
})

function RouteComponent() {
    const {slug} = Route.useParams();

  return <ItemInfo list = {coverart} slug = {slug}></ItemInfo> 
}
