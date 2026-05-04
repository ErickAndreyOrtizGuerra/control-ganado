import { NavLink } from 'react-router-dom'
import { Home, Grid2x2, Plus, HeartPulse } from 'lucide-react'

const tabs = [
  { to: '/',       label: 'Inicio',  Icon: Home },
  { to: '/ganado', label: 'Ganado',  Icon: Grid2x2 },
  { to: '/agregar', label: '',       Icon: Plus },
  { to: '/salud',  label: 'Salud',   Icon: HeartPulse },
]

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200">
      <div className="flex items-end justify-around h-16 max-w-lg mx-auto px-2">
        {tabs.map(({ to, label, Icon }) => {
          const isAdd = to === '/agregar'
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className="flex-1 flex flex-col items-center justify-end pb-2 min-h-[48px]"
            >
              {({ isActive }) =>
                isAdd ? (
                  <div
                    className="w-13 h-13 rounded-full flex items-center justify-center shadow-lg -mt-5 mb-1"
                    style={{ backgroundColor: '#2D5016', width: 52, height: 52 }}
                  >
                    <Icon size={26} color="white" strokeWidth={2.5} />
                  </div>
                ) : (
                  <>
                    <Icon
                      size={22}
                      strokeWidth={isActive ? 2.5 : 1.8}
                      color={isActive ? '#2D5016' : '#9CA3AF'}
                      fill={isActive ? '#2D5016' : 'none'}
                    />
                    <span
                      className="text-[10px] font-medium mt-0.5"
                      style={{ color: isActive ? '#2D5016' : '#9CA3AF' }}
                    >
                      {label}
                    </span>
                  </>
                )
              }
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
