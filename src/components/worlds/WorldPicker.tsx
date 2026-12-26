import { motion } from 'motion/react';
import { Check, LayoutGrid } from 'lucide-react';
import { thumb, WORLDS, type WorldId } from './data';

/** Three photographs to choose from. Nothing to read beyond a name. */
const CROP: Record<WorldId, string> = { dome: 'object-[50%_36%]', lamps: 'object-[50%_44%]', library: 'object-[50%_62%]' };
export function WorldPicker({ value, big, onPick, onTiles }: { value?: WorldId | 'tiles'; /** Fills a phone screen, for the first choice. */ big?: boolean; onPick: (id: WorldId) => void; onTiles?: () => void }) {
  return (
    <div className="grid gap-4">
      <div role="group" aria-label="Choose a place" className={`grid gap-2.5 sm:grid-cols-3 sm:gap-4 ${big ? '' : 'grid-cols-3'}`}>
        {WORLDS.map(({ id, name, icon: Icon }, i) => (
          <motion.button key={id} aria-pressed={value === id} onClick={() => onPick(id)} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, duration: 0.4 }} whileTap={{ scale: 0.97 }}
            className={`group relative overflow-hidden ${big ? 'h-[calc((100dvh-20.5rem)/3)] min-h-32 sm:h-auto' : 'aspect-[3/5]'} rounded-3xl text-left text-white ring-offset-4 ring-offset-plaster sm:aspect-[4/5] ${value === id ? 'ring-4 ring-accent' : ''}`}>
            <img src={thumb(id)} alt="" className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${big ? `${CROP[id]} sm:object-center` : ''}`} />
            <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-[#14110f]/90 via-[#14110f]/55 to-transparent p-3 pt-14 text-base font-semibold sm:p-5 sm:pt-20 sm:text-xl"><Icon size={20} className="shrink-0" />{name}</span>
            {value === id && <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-accent text-on-accent"><Check size={18} strokeWidth={3} /></span>}
          </motion.button>
        ))}
      </div>
      {onTiles && <button aria-pressed={value === 'tiles'} className="btn btn-line justify-self-center" onClick={onTiles}><LayoutGrid size={20} />Simple tiles</button>}
    </div>
  );
}
