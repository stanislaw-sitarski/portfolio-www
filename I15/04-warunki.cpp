#include <iostream>
#include <cmath>
using namespace std;

int main() {
	//czy uczen zdal
	double srednia, frekwencja;
	const double MIN_SREDNIA = 3.0;
	const double MIN_FREKWENCJA = 50.0; 
	
	cout << "Podaj srednia ocen: ";
	cin >> srednia;

	cout << "Podaj frekwencje w procentach: ";
	cin >> frekwencja;
	
	if (srednia >=MIN_SREDNIA && frekwencja >=MIN_FREKWENCJA)
	{
		cout << "Uczen zdal!!!" << endl;
	}
	else
	{
		cout << "Uczen nie zdal" << endl;
	}
	
	//Parzyste liczby
	int liczba;

	cout << "Podaj liczbe calkowita: ";
	cin >> liczba;

	if (liczba % 2 == 0)
	{
		cout << "Liczba parzysta" << endl;
	}
	else
	{
		cout << "Liczba nieparzysta" << endl;
	}
	
	//warunek trojkata
	double a, b, c;

	cout << "Podaj trzy boki trojkata:" ;
	cin >> a >> b >> c;

	if (a + b > c && a + c > b && b + c > a)
	{
		cout << "Mozna utworzyc trojkat" << endl;
	}
	else
	{
		cout << "Nie mozna utworzyc trojkata" << endl;
	}

	//pierwiastek kwadratowy
	double x;
	
	cout << "Podaj liczbe do pierwiastkowania: ";
	cin >> x;

	if (x >= 0)
	{
		cout << "Pierwiastek: " << sqrt(x) << endl;
	}
	else
	{
		cout << "Nie mozna obliczyc pierwiastka" << endl;
	}
	
	return 0;
}
