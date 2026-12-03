import React from 'react';
import { X, Ruler } from 'lucide-react';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-sagas-white w-full max-w-lg rounded-xl shadow-2xl overflow-hidden flex flex-col border border-sagas-borderSoft">
        <div className="bg-sagas-linen p-4 border-b border-sagas-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800">
              <Ruler size={18} />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-sagas-ink">Tabela de Medidas SAGAS</h3>
              <p className="text-[11px] text-sagas-stone">Valores em centímetros (cm)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-sagas-borderSoft flex items-center justify-center text-sagas-stone"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs text-sagas-ink">
          <div>
            <h4 className="font-bold text-sagas-ink mb-2">Grade Infantil (2 a 10 anos)</h4>
            <div className="overflow-x-auto rounded-xl border border-sagas-border">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-sagas-linen border-b border-sagas-border text-sagas-stone font-bold">
                    <th className="p-2.5">Tam.</th>
                    <th className="p-2.5">Idade</th>
                    <th className="p-2.5">Busto</th>
                    <th className="p-2.5">Cintura</th>
                    <th className="p-2.5">Estatura</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  <tr>
                    <td className="p-2.5 font-bold text-sagas-terracotta">P</td>
                    <td className="p-2.5">2-3 anos</td>
                    <td className="p-2.5">52 cm</td>
                    <td className="p-2.5">50 cm</td>
                    <td className="p-2.5">88-98 cm</td>
                  </tr>
                  <tr className="bg-orange-50/30">
                    <td className="p-2.5 font-bold text-sagas-terracotta">M</td>
                    <td className="p-2.5">4-5 anos</td>
                    <td className="p-2.5">56 cm</td>
                    <td className="p-2.5">54 cm</td>
                    <td className="p-2.5">99-112 cm</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-sagas-terracotta">G</td>
                    <td className="p-2.5">6-7 anos</td>
                    <td className="p-2.5">62 cm</td>
                    <td className="p-2.5">58 cm</td>
                    <td className="p-2.5">113-125 cm</td>
                  </tr>
                  <tr className="bg-orange-50/30">
                    <td className="p-2.5 font-bold text-sagas-terracotta">GG</td>
                    <td className="p-2.5">8-10 anos</td>
                    <td className="p-2.5">68 cm</td>
                    <td className="p-2.5">62 cm</td>
                    <td className="p-2.5">126-140 cm</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-3 bg-sagas-linen rounded-xl text-sagas-stone text-[11px] space-y-1">
            <p className="font-bold text-sagas-ink">Como medir:</p>
            <p>• <strong>Busto:</strong> Meça com a fita métrica em volta da parte mais saliente do tórax.</p>
            <p>• <strong>Estatura:</strong> Criança descalça, encostada na parede dos pés ao topo da cabeça.</p>
            <p>• Se estiver entre dois tamanhos, sugerimos escolher o maior para maior durabilidade.</p>
          </div>
        </div>

        <div className="p-3 bg-sagas-linen border-t border-sagas-border flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-sagas-ink text-white text-xs font-bold rounded-full hover:bg-black"
          >
            Fechar Tabela
          </button>
        </div>
      </div>
    </div>
  );
};
