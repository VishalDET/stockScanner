import React from 'react';
import { InventoryList } from '../components/InventoryList';

export const Inventory: React.FC = () => {
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
            </div>
            <InventoryList />
        </div>
    );
};
